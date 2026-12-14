export type Guess = { guesserId: string; guessedOwnerId: string };
export type Vote = { voterId: string; ownerId: string };

export type RoundScore = {
  guessPoints: number; // giver 3 / correct guesser 2
  decoyPoints: number; // others guessed your picture as the giver's
  votePoints: number;  // best picture votes
};

export function scoreRound(input: {
  giverId: string;
  playerIds: string[];
  guesses: Guess[];
  votes: Vote[];
}): Record<string, RoundScore> {
  const { giverId, playerIds, guesses, votes } = input;

  const result: Record<string, RoundScore> = Object.fromEntries(
    playerIds.map((id) => [id, { guessPoints: 0, decoyPoints: 0, votePoints: 0 }])
  );

  // Ignore invalid rows: self-guesses and guesses by the giver
  const validGuesses = guesses.filter(
    (g) => g.guesserId !== giverId && g.guesserId !== g.guessedOwnerId
  );
  const validVotes = votes.filter((v) => v.voterId !== v.ownerId);

  const guesserCount = playerIds.length - 1;
  const correct = validGuesses.filter((g) => g.guessedOwnerId === giverId);
  const wrong = validGuesses.filter((g) => g.guessedOwnerId !== giverId);

  // Dixit rule: points only if some, but not all, guessers were correct
  if (correct.length > 0 && correct.length < guesserCount) {
    result[giverId].guessPoints += 3;
    for (const g of correct) result[g.guesserId].guessPoints += 2;
  }

  // Decoy points: 1 per wrong guess that landed on your picture
  for (const g of wrong) result[g.guessedOwnerId].decoyPoints += 1;

  // Best picture votes: 1 per vote
  for (const v of validVotes) result[v.ownerId].votePoints += 1;

  return result;
}