use {
    anchor_lang::{
        prelude::Pubkey,
        solana_program::{instruction::Instruction, system_program},
        AccountDeserialize, InstructionData, ToAccountMetas,
    },
    cryptoverse::state::{ArenaMatch, MatchMode, MatchStatus, PlayerProfile},
    litesvm::LiteSVM,
    solana_keypair::Keypair,
    solana_message::{Message, VersionedMessage},
    solana_signer::Signer,
    solana_transaction::versioned::VersionedTransaction,
};

fn setup_svm() -> (LiteSVM, Pubkey) {
    let program_id = cryptoverse::id();
    let mut svm = LiteSVM::new();
    let bytes = include_bytes!(concat!(
        env!("CARGO_TARGET_TMPDIR"),
        "/../deploy/cryptoverse.so"
    ));
    svm.add_program(program_id, bytes).unwrap();
    (svm, program_id)
}

fn send_ix(
    svm: &mut LiteSVM,
    ix: Instruction,
    payer: &Keypair,
    extra_signers: &[&Keypair],
) -> Result<(), String> {
    let blockhash = svm.latest_blockhash();
    let msg = Message::new_with_blockhash(&[ix], Some(&payer.pubkey()), &blockhash);
    let mut signers: Vec<&Keypair> = vec![payer];
    signers.extend_from_slice(extra_signers);
    let tx = VersionedTransaction::try_new(VersionedMessage::Legacy(msg), &signers)
        .map_err(|e| format!("{e:?}"))?;
    svm.send_transaction(tx)
        .map(|_| ())
        .map_err(|e| format!("{e:?}"))
}

fn read_account<T: AccountDeserialize>(svm: &LiteSVM, address: &Pubkey) -> T {
    let acc = svm.get_account(address).expect("account should exist");
    let mut data: &[u8] = &acc.data;
    T::try_deserialize(&mut data).expect("account should deserialize")
}

#[test]
fn test_player_profile_and_world_clear() {
    let (mut svm, program_id) = setup_svm();
    let player = Keypair::new();
    svm.airdrop(&player.pubkey(), 2_000_000_000).unwrap();

    let (profile_pda, _) = Pubkey::find_program_address(
        &[cryptoverse::constants::PLAYER_SEED, player.pubkey().as_ref()],
        &program_id,
    );

    // 1. Initialize PlayerProfile
    let init_ix = Instruction::new_with_bytes(
        program_id,
        &cryptoverse::instruction::InitializePlayer {}.data(),
        cryptoverse::accounts::InitializePlayer {
            authority: player.pubkey(),
            player_profile: profile_pda,
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    );
    send_ix(&mut svm, init_ix, &player, &[]).expect("init player should succeed");

    let profile: PlayerProfile = read_account(&svm, &profile_pda);
    assert_eq!(profile.authority, player.pubkey());
    assert_eq!(profile.completed_worlds_mask, 0);
    assert_eq!(profile.onchain_xp, 0);

    // 2. Clear World 1 & World 5
    for world_id in [1u8, 5u8] {
        let clear_ix = Instruction::new_with_bytes(
            program_id,
            &cryptoverse::instruction::RecordWorldClear { world_id }.data(),
            cryptoverse::accounts::RecordWorldClear {
                authority: player.pubkey(),
                player_profile: profile_pda,
            }
            .to_account_metas(None),
        );
        send_ix(&mut svm, clear_ix, &player, &[]).expect("world clear should succeed");
    }

    let profile: PlayerProfile = read_account(&svm, &profile_pda);
    assert_eq!(profile.completed_worlds_mask, (1 << 0) | (1 << 4));
    assert_eq!(profile.equipped_gear_mask, (1 << 0) | (1 << 4));
    assert_eq!(profile.onchain_xp, 500);

    // 3. Idempotent re-clear should not double-mint XP (advance blockhash so tx signature is unique)
    svm.expire_blockhash();
    let re_clear_ix = Instruction::new_with_bytes(
        program_id,
        &cryptoverse::instruction::RecordWorldClear { world_id: 1 }.data(),
        cryptoverse::accounts::RecordWorldClear {
            authority: player.pubkey(),
            player_profile: profile_pda,
        }
        .to_account_metas(None),
    );
    send_ix(&mut svm, re_clear_ix, &player, &[]).expect("idempotent re-clear should succeed");
    let profile: PlayerProfile = read_account(&svm, &profile_pda);
    assert_eq!(profile.onchain_xp, 500);

    // 4. Out-of-range world_id (13) must fail
    let bad_ix = Instruction::new_with_bytes(
        program_id,
        &cryptoverse::instruction::RecordWorldClear { world_id: 13 }.data(),
        cryptoverse::accounts::RecordWorldClear {
            authority: player.pubkey(),
            player_profile: profile_pda,
        }
        .to_account_metas(None),
    );
    assert!(send_ix(&mut svm, bad_ix, &player, &[]).is_err());
}

#[test]
fn test_solo_blitz_session_key_and_settlement() {
    let (mut svm, program_id) = setup_svm();
    let player = Keypair::new();
    let session_key = Keypair::new();
    svm.airdrop(&player.pubkey(), 2_000_000_000).unwrap();
    svm.airdrop(&session_key.pubkey(), 1_000_000_000).unwrap();

    let (profile_pda, _) = Pubkey::find_program_address(
        &[cryptoverse::constants::PLAYER_SEED, player.pubkey().as_ref()],
        &program_id,
    );
    let init_ix = Instruction::new_with_bytes(
        program_id,
        &cryptoverse::instruction::InitializePlayer {}.data(),
        cryptoverse::accounts::InitializePlayer {
            authority: player.pubkey(),
            player_profile: profile_pda,
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    );
    send_ix(&mut svm, init_ix, &player, &[]).unwrap();

    let match_id = *b"SOLO0001";
    let snapshot_hash = [0xAB; 32];
    let (match_pda, _) = Pubkey::find_program_address(
        &[cryptoverse::constants::MATCH_SEED, match_id.as_ref()],
        &program_id,
    );

    // Create SoloBlitz ArenaMatch bound to CoinGecko snapshot_hash & ephemeral session_key
    let create_ix = Instruction::new_with_bytes(
        program_id,
        &cryptoverse::instruction::CreateArenaMatch {
            match_id,
            mode: MatchMode::SoloBlitz,
            snapshot_hash,
            session_key: session_key.pubkey(),
        }
        .data(),
        cryptoverse::accounts::CreateArenaMatch {
            player_one: player.pubkey(),
            arena_match: match_pda,
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    );
    send_ix(&mut svm, create_ix, &player, &[]).unwrap();

    // Submit 5 correct answers signed ONLY by the ephemeral session_key
    for round in 0..5u8 {
        let answer_ix = Instruction::new_with_bytes(
            program_id,
            &cryptoverse::instruction::SubmitArenaAnswer {
                round_index: round,
                is_correct: true,
                response_ms: 1500,
            }
            .data(),
            cryptoverse::accounts::SubmitArenaAnswer {
                signer: session_key.pubkey(),
                arena_match: match_pda,
            }
            .to_account_metas(None),
        );
        send_ix(&mut svm, answer_ix, &session_key, &[]).expect("session key submission should succeed");
    }

    let m: ArenaMatch = read_account(&svm, &match_pda);
    assert_eq!(m.status, MatchStatus::Finished);
    assert_eq!(m.winner, player.pubkey());
    assert_eq!(m.p2_hp, 0);
    assert_eq!(m.p1_round, 5);
    assert!(m.p1_score >= 1000);

    // Settle ArenaMatch onto PlayerProfile
    let settle_ix = Instruction::new_with_bytes(
        program_id,
        &cryptoverse::instruction::SettlePlayerArena {}.data(),
        cryptoverse::accounts::SettlePlayerArena {
            authority: player.pubkey(),
            player_profile: profile_pda,
            arena_match: match_pda,
        }
        .to_account_metas(None),
    );
    send_ix(&mut svm, settle_ix, &player, &[]).unwrap();

    let profile: PlayerProfile = read_account(&svm, &profile_pda);
    assert_eq!(profile.arena_games, 1);
    assert_eq!(profile.arena_wins, 1);
    assert_eq!(profile.best_arena_score, m.p1_score);
    assert_eq!(profile.onchain_xp, 150);

    // Double settlement must fail
    let double_settle_ix = Instruction::new_with_bytes(
        program_id,
        &cryptoverse::instruction::SettlePlayerArena {}.data(),
        cryptoverse::accounts::SettlePlayerArena {
            authority: player.pubkey(),
            player_profile: profile_pda,
            arena_match: match_pda,
        }
        .to_account_metas(None),
    );
    assert!(send_ix(&mut svm, double_settle_ix, &player, &[]).is_err());
}

#[test]
fn test_pvp_duel_and_security_guards() {
    let (mut svm, program_id) = setup_svm();
    let p1 = Keypair::new();
    let p2 = Keypair::new();
    let intruder = Keypair::new();
    let p1_sess = Keypair::new();
    let p2_sess = Keypair::new();
    for kp in [&p1, &p2, &intruder, &p1_sess, &p2_sess] {
        svm.airdrop(&kp.pubkey(), 2_000_000_000).unwrap();
    }

    let match_id = *b"PVP00001";
    let (match_pda, _) = Pubkey::find_program_address(
        &[cryptoverse::constants::MATCH_SEED, match_id.as_ref()],
        &program_id,
    );

    // P1 creates PvP match
    let create_ix = Instruction::new_with_bytes(
        program_id,
        &cryptoverse::instruction::CreateArenaMatch {
            match_id,
            mode: MatchMode::PvpDuel,
            snapshot_hash: [0x11; 32],
            session_key: p1_sess.pubkey(),
        }
        .data(),
        cryptoverse::accounts::CreateArenaMatch {
            player_one: p1.pubkey(),
            arena_match: match_pda,
            system_program: system_program::ID,
        }
        .to_account_metas(None),
    );
    send_ix(&mut svm, create_ix, &p1, &[]).unwrap();

    // P1 cannot join their own match
    let self_join_ix = Instruction::new_with_bytes(
        program_id,
        &cryptoverse::instruction::JoinArenaMatch {
            session_key: p1_sess.pubkey(),
        }
        .data(),
        cryptoverse::accounts::JoinArenaMatch {
            player_two: p1.pubkey(),
            arena_match: match_pda,
        }
        .to_account_metas(None),
    );
    assert!(send_ix(&mut svm, self_join_ix, &p1, &[]).is_err());

    // P2 joins cleanly
    let join_ix = Instruction::new_with_bytes(
        program_id,
        &cryptoverse::instruction::JoinArenaMatch {
            session_key: p2_sess.pubkey(),
        }
        .data(),
        cryptoverse::accounts::JoinArenaMatch {
            player_two: p2.pubkey(),
            arena_match: match_pda,
        }
        .to_account_metas(None),
    );
    send_ix(&mut svm, join_ix, &p2, &[]).unwrap();

    // Unauthorized intruder cannot submit answers
    let intruder_ix = Instruction::new_with_bytes(
        program_id,
        &cryptoverse::instruction::SubmitArenaAnswer {
            round_index: 0,
            is_correct: true,
            response_ms: 500,
        }
        .data(),
        cryptoverse::accounts::SubmitArenaAnswer {
            signer: intruder.pubkey(),
            arena_match: match_pda,
        }
        .to_account_metas(None),
    );
    assert!(send_ix(&mut svm, intruder_ix, &intruder, &[]).is_err());

    // P1 scores 5 straight fast hits (KO P2 HP to 0)
    for round in 0..5u8 {
        let p1_ix = Instruction::new_with_bytes(
            program_id,
            &cryptoverse::instruction::SubmitArenaAnswer {
                round_index: round,
                is_correct: true,
                response_ms: 1200,
            }
            .data(),
            cryptoverse::accounts::SubmitArenaAnswer {
                signer: p1_sess.pubkey(),
                arena_match: match_pda,
            }
            .to_account_metas(None),
        );
        send_ix(&mut svm, p1_ix, &p1_sess, &[]).unwrap();
    }

    let m: ArenaMatch = read_account(&svm, &match_pda);
    assert_eq!(m.status, MatchStatus::Finished);
    assert_eq!(m.winner, p1.pubkey());
    assert_eq!(m.p2_hp, 0);
}
