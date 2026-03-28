#![cfg(test)]

use super::*;
use soroban_sdk::{
    testutils::{Address as _, Ledger},
    token::{StellarAssetClient, TokenClient},
    Address, Env, String,
};

fn create_token_contract<'a>(
    env: &Env,
    admin: &Address,
) -> (TokenClient<'a>, StellarAssetClient<'a>) {
    let sac = env.register_stellar_asset_contract_v2(admin.clone());
    (
        TokenClient::new(env, &sac.address()),
        StellarAssetClient::new(env, &sac.address()),
    )
}

#[test]
fn test_initialize() {
    let env = Env::default();
    env.mock_all_auths();

    let admin = Address::generate(&env);
    let contract_id = env.register(PayToVoteContract, ());
    let client = PayToVoteContractClient::new(&env, &contract_id);

    client.initialize(&admin);
    assert_eq!(client.get_poll_count(), 0);
}

#[test]
fn test_create_poll() {
    let env = Env::default();
    env.mock_all_auths();

    let admin = Address::generate(&env);
    let creator = Address::generate(&env);
    let option_a_wallet = Address::generate(&env);
    let option_b_wallet = Address::generate(&env);

    let contract_id = env.register(PayToVoteContract, ());
    let client = PayToVoteContractClient::new(&env, &contract_id);

    client.initialize(&admin);

    let poll_id = client.create_poll(
        &creator,
        &String::from_str(&env, "Best Programming Language"),
        &String::from_str(&env, "Vote for your favorite programming language"),
        &String::from_str(&env, "Rust"),
        &option_a_wallet,
        &String::from_str(&env, "Python"),
        &option_b_wallet,
        &0u64, // No time limit
    );

    assert_eq!(poll_id, 0);
    assert_eq!(client.get_poll_count(), 1);

    let poll = client.get_poll(&poll_id);
    assert_eq!(
        poll.title,
        String::from_str(&env, "Best Programming Language")
    );
    assert_eq!(poll.option_a.wallet, option_a_wallet);
    assert_eq!(poll.option_b.wallet, option_b_wallet);
    assert_eq!(poll.is_active, true);
}

#[test]
fn test_vote_with_payment() {
    let env = Env::default();
    env.mock_all_auths();

    let admin = Address::generate(&env);
    let creator = Address::generate(&env);
    let voter = Address::generate(&env);
    let option_a_wallet = Address::generate(&env);
    let option_b_wallet = Address::generate(&env);

    // Setup token for voting payments
    let (_token_client, _token_admin) = create_token_contract(&env, &admin);
    let token_address = env
        .register_stellar_asset_contract_v2(admin.clone())
        .address();
    let token_client = TokenClient::new(&env, &token_address);
    let token_admin = StellarAssetClient::new(&env, &token_address);

    // Mint tokens to voter
    token_admin.mint(&voter, &10000000); // 10 XLM worth

    let contract_id = env.register(PayToVoteContract, ());
    let client = PayToVoteContractClient::new(&env, &contract_id);

    client.initialize(&admin);

    // Create poll
    let poll_id = client.create_poll(
        &creator,
        &String::from_str(&env, "Best Programming Language"),
        &String::from_str(&env, "Vote for your favorite programming language"),
        &String::from_str(&env, "Rust"),
        &option_a_wallet,
        &String::from_str(&env, "Python"),
        &option_b_wallet,
        &0u64,
    );

    // Cast vote for Option A (0)
    client.vote_with_payment(&voter, &poll_id, &0u32, &token_address);

    // Check results
    let results = client.get_results(&poll_id);
    assert_eq!(results.option_a_votes, 1);
    assert_eq!(results.option_b_votes, 0);
    assert_eq!(results.total_votes, 1);
    assert_eq!(results.total_value, VOTE_COST);

    // Check voter's balance decreased
    let voter_balance = token_client.balance(&voter);
    assert_eq!(voter_balance, 10000000 - VOTE_COST);

    // Check option A wallet received the vote payment
    let option_a_balance = token_client.balance(&option_a_wallet);
    assert_eq!(option_a_balance, VOTE_COST);

    // Check voter has voted
    assert_eq!(client.has_voted(&poll_id, &voter), true);
    assert_eq!(client.get_voter_choice(&poll_id, &voter), Some(0));
}

#[test]
fn test_multiple_votes() {
    let env = Env::default();
    env.mock_all_auths();

    let admin = Address::generate(&env);
    let creator = Address::generate(&env);
    let voter1 = Address::generate(&env);
    let voter2 = Address::generate(&env);
    let voter3 = Address::generate(&env);
    let option_a_wallet = Address::generate(&env);
    let option_b_wallet = Address::generate(&env);

    // Setup tokens
    let sac = env.register_stellar_asset_contract_v2(admin.clone());
    let token_address = sac.address();
    let token_admin = StellarAssetClient::new(&env, &token_address);

    // Mint tokens to voters
    token_admin.mint(&voter1, &10000000);
    token_admin.mint(&voter2, &10000000);
    token_admin.mint(&voter3, &10000000);

    let contract_id = env.register(PayToVoteContract, ());
    let client = PayToVoteContractClient::new(&env, &contract_id);

    client.initialize(&admin);

    // Create poll
    let poll_id = client.create_poll(
        &creator,
        &String::from_str(&env, "Pizza or Tacos"),
        &String::from_str(&env, "Which is better?"),
        &String::from_str(&env, "Pizza"),
        &option_a_wallet,
        &String::from_str(&env, "Tacos"),
        &option_b_wallet,
        &0u64,
    );

    // Vote: 2 for Pizza (Option A), 1 for Tacos (Option B)
    client.vote_with_payment(&voter1, &poll_id, &0u32, &token_address);
    client.vote_with_payment(&voter2, &poll_id, &0u32, &token_address);
    client.vote_with_payment(&voter3, &poll_id, &1u32, &token_address);

    // Check results
    let results = client.get_results(&poll_id);
    assert_eq!(results.option_a_votes, 2);
    assert_eq!(results.option_b_votes, 1);
    assert_eq!(results.total_votes, 3);
    assert_eq!(results.total_value, 3 * VOTE_COST);

    // Check individual vote counts
    let (option_a_votes, option_b_votes) = client.get_vote_count(&poll_id);
    assert_eq!(option_a_votes, 2);
    assert_eq!(option_b_votes, 1);

    // Check all voters have voted
    assert_eq!(client.has_voted(&poll_id, &voter1), true);
    assert_eq!(client.has_voted(&poll_id, &voter2), true);
    assert_eq!(client.has_voted(&poll_id, &voter3), true);
}

#[test]
#[should_panic(expected = "You have already voted in this poll")]
fn test_cannot_vote_twice() {
    let env = Env::default();
    env.mock_all_auths();

    let admin = Address::generate(&env);
    let creator = Address::generate(&env);
    let voter = Address::generate(&env);
    let option_a_wallet = Address::generate(&env);
    let option_b_wallet = Address::generate(&env);

    let sac = env.register_stellar_asset_contract_v2(admin.clone());
    let token_address = sac.address();
    let token_admin = StellarAssetClient::new(&env, &token_address);
    token_admin.mint(&voter, &10000000);

    let contract_id = env.register(PayToVoteContract, ());
    let client = PayToVoteContractClient::new(&env, &contract_id);

    client.initialize(&admin);

    let poll_id = client.create_poll(
        &creator,
        &String::from_str(&env, "Test Poll"),
        &String::from_str(&env, "Description"),
        &String::from_str(&env, "A"),
        &option_a_wallet,
        &String::from_str(&env, "B"),
        &option_b_wallet,
        &0u64,
    );

    // Vote twice - should panic
    client.vote_with_payment(&voter, &poll_id, &0u32, &token_address);
    client.vote_with_payment(&voter, &poll_id, &1u32, &token_address); // This should fail
}

#[test]
#[should_panic(expected = "Invalid option index")]
fn test_invalid_option_index() {
    let env = Env::default();
    env.mock_all_auths();

    let admin = Address::generate(&env);
    let creator = Address::generate(&env);
    let voter = Address::generate(&env);
    let option_a_wallet = Address::generate(&env);
    let option_b_wallet = Address::generate(&env);

    let sac = env.register_stellar_asset_contract_v2(admin.clone());
    let token_address = sac.address();
    let token_admin = StellarAssetClient::new(&env, &token_address);
    token_admin.mint(&voter, &10000000);

    let contract_id = env.register(PayToVoteContract, ());
    let client = PayToVoteContractClient::new(&env, &contract_id);

    client.initialize(&admin);

    let poll_id = client.create_poll(
        &creator,
        &String::from_str(&env, "Test Poll"),
        &String::from_str(&env, "Description"),
        &String::from_str(&env, "A"),
        &option_a_wallet,
        &String::from_str(&env, "B"),
        &option_b_wallet,
        &0u64,
    );

    // Try to vote with invalid option index (2) - should panic
    client.vote_with_payment(&voter, &poll_id, &2u32, &token_address);
}

#[test]
fn test_close_poll() {
    let env = Env::default();
    env.mock_all_auths();

    let admin = Address::generate(&env);
    let creator = Address::generate(&env);
    let option_a_wallet = Address::generate(&env);
    let option_b_wallet = Address::generate(&env);

    let contract_id = env.register(PayToVoteContract, ());
    let client = PayToVoteContractClient::new(&env, &contract_id);

    client.initialize(&admin);

    let poll_id = client.create_poll(
        &creator,
        &String::from_str(&env, "Test Poll"),
        &String::from_str(&env, "Description"),
        &String::from_str(&env, "A"),
        &option_a_wallet,
        &String::from_str(&env, "B"),
        &option_b_wallet,
        &0u64,
    );

    // Close the poll
    client.close_poll(&poll_id, &creator);

    let poll = client.get_poll(&poll_id);
    assert_eq!(poll.is_active, false);
}

#[test]
#[should_panic(expected = "Only the poll creator can close the poll")]
fn test_only_creator_can_close() {
    let env = Env::default();
    env.mock_all_auths();

    let admin = Address::generate(&env);
    let creator = Address::generate(&env);
    let non_creator = Address::generate(&env);
    let option_a_wallet = Address::generate(&env);
    let option_b_wallet = Address::generate(&env);

    let contract_id = env.register(PayToVoteContract, ());
    let client = PayToVoteContractClient::new(&env, &contract_id);

    client.initialize(&admin);

    let poll_id = client.create_poll(
        &creator,
        &String::from_str(&env, "Test Poll"),
        &String::from_str(&env, "Description"),
        &String::from_str(&env, "A"),
        &option_a_wallet,
        &String::from_str(&env, "B"),
        &option_b_wallet,
        &0u64,
    );

    // Try to close with non-creator - should panic
    client.close_poll(&poll_id, &non_creator);
}

#[test]
fn test_poll_with_duration() {
    let env = Env::default();
    env.mock_all_auths();

    let admin = Address::generate(&env);
    let creator = Address::generate(&env);
    let voter = Address::generate(&env);
    let option_a_wallet = Address::generate(&env);
    let option_b_wallet = Address::generate(&env);

    // Setup ledger with initial timestamp
    env.ledger().set(soroban_sdk::testutils::LedgerInfo {
        timestamp: 1000,
        protocol_version: 25,
        sequence_number: 1,
        network_id: [0; 32],
        base_reserve: 0,
        min_temp_entry_ttl: 0,
        min_persistent_entry_ttl: 0,
        max_entry_ttl: 0,
    });

    let sac = env.register_stellar_asset_contract_v2(admin.clone());
    let token_address = sac.address();
    let token_admin = StellarAssetClient::new(&env, &token_address);
    token_admin.mint(&voter, &10000000);

    let contract_id = env.register(PayToVoteContract, ());
    let client = PayToVoteContractClient::new(&env, &contract_id);

    client.initialize(&admin);

    // Create poll with 500 second duration
    let poll_id = client.create_poll(
        &creator,
        &String::from_str(&env, "Time Limited Poll"),
        &String::from_str(&env, "This poll ends in 500 seconds"),
        &String::from_str(&env, "Yes"),
        &option_a_wallet,
        &String::from_str(&env, "No"),
        &option_b_wallet,
        &500u64, // Ends at 1000 + 500 = 1500
    );

    let poll = client.get_poll(&poll_id);
    assert_eq!(poll.ends_at, 1500);

    // Vote while poll is active
    client.vote_with_payment(&voter, &poll_id, &0u32, &token_address);

    // Advance time past the end
    env.ledger().set(soroban_sdk::testutils::LedgerInfo {
        timestamp: 1600,
        protocol_version: 25,
        sequence_number: 2,
        network_id: [0; 32],
        base_reserve: 0,
        min_temp_entry_ttl: 0,
        min_persistent_entry_ttl: 0,
        max_entry_ttl: 0,
    });

    // Try to vote again (should fail because poll ended)
    // Note: This would need another voter since the first one already voted
}

#[test]
fn test_get_vote_cost() {
    let env = Env::default();
    env.mock_all_auths();

    let admin = Address::generate(&env);
    let contract_id = env.register(PayToVoteContract, ());
    let client = PayToVoteContractClient::new(&env, &contract_id);

    client.initialize(&admin);

    // Check that vote cost is 0.1 XLM = 1000000 stroops
    assert_eq!(client.get_vote_cost(), 1000000);
}

#[test]
fn test_get_votes() {
    let env = Env::default();
    env.mock_all_auths();

    let admin = Address::generate(&env);
    let creator = Address::generate(&env);
    let voter = Address::generate(&env);
    let option_a_wallet = Address::generate(&env);
    let option_b_wallet = Address::generate(&env);

    let sac = env.register_stellar_asset_contract_v2(admin.clone());
    let token_address = sac.address();
    let token_admin = StellarAssetClient::new(&env, &token_address);
    token_admin.mint(&voter, &10000000);

    let contract_id = env.register(PayToVoteContract, ());
    let client = PayToVoteContractClient::new(&env, &contract_id);

    client.initialize(&admin);

    let poll_id = client.create_poll(
        &creator,
        &String::from_str(&env, "Test Poll"),
        &String::from_str(&env, "Description"),
        &String::from_str(&env, "Option A"),
        &option_a_wallet,
        &String::from_str(&env, "Option B"),
        &option_b_wallet,
        &0u64,
    );

    // Cast vote
    client.vote_with_payment(&voter, &poll_id, &0u32, &token_address);

    // Get vote records
    let votes = client.get_votes(&poll_id);
    assert_eq!(votes.len(), 1);

    let vote = votes.get(0).unwrap();
    assert_eq!(vote.voter, voter);
    assert_eq!(vote.option_index, 0);
    assert_eq!(vote.amount, VOTE_COST);
}

#[test]
#[should_panic(expected = "Poll is not active")]
fn test_cannot_vote_on_closed_poll() {
    let env = Env::default();
    env.mock_all_auths();

    let admin = Address::generate(&env);
    let creator = Address::generate(&env);
    let voter = Address::generate(&env);
    let option_a_wallet = Address::generate(&env);
    let option_b_wallet = Address::generate(&env);

    let sac = env.register_stellar_asset_contract_v2(admin.clone());
    let token_address = sac.address();
    let token_admin = StellarAssetClient::new(&env, &token_address);
    token_admin.mint(&voter, &10000000);

    let contract_id = env.register(PayToVoteContract, ());
    let client = PayToVoteContractClient::new(&env, &contract_id);

    client.initialize(&admin);

    let poll_id = client.create_poll(
        &creator,
        &String::from_str(&env, "Test Poll"),
        &String::from_str(&env, "Description"),
        &String::from_str(&env, "A"),
        &option_a_wallet,
        &String::from_str(&env, "B"),
        &option_b_wallet,
        &0u64,
    );

    // Close the poll
    client.close_poll(&poll_id, &creator);

    // Try to vote on closed poll - should panic
    client.vote_with_payment(&voter, &poll_id, &0u32, &token_address);
}

#[test]
#[should_panic(expected = "Option wallets must be different")]
fn test_same_wallet_not_allowed() {
    let env = Env::default();
    env.mock_all_auths();

    let admin = Address::generate(&env);
    let creator = Address::generate(&env);
    let same_wallet = Address::generate(&env);

    let contract_id = env.register(PayToVoteContract, ());
    let client = PayToVoteContractClient::new(&env, &contract_id);

    client.initialize(&admin);

    // Try to create poll with same wallet for both options - should panic
    client.create_poll(
        &creator,
        &String::from_str(&env, "Test Poll"),
        &String::from_str(&env, "Description"),
        &String::from_str(&env, "A"),
        &same_wallet,
        &String::from_str(&env, "B"),
        &same_wallet, // Same wallet as option A
        &0u64,
    );
}
