export interface ReviewState {
  queue: string[];
  position: number;
  mastered: string[];
  missed: string[];
  round: number;
}

export function createReviewSession(ids: string[]): ReviewState {
  return { queue: [...new Set(ids)], position: 0, mastered: [], missed: [], round: 1 };
}

export function rateReviewCard(state: ReviewState, remembered: boolean): ReviewState {
  const id = state.queue[state.position];
  if (!id) return state;
  return {
    ...state,
    position: state.position + 1,
    mastered: remembered ? [...new Set([...state.mastered, id])] : state.mastered.filter((item) => item !== id),
    missed: remembered ? state.missed : [...new Set([...state.missed, id])],
  };
}

export function repeatMissedCards(state: ReviewState): ReviewState {
  if (state.position < state.queue.length || state.missed.length === 0) return state;
  return { ...state, queue: state.missed, position: 0, missed: [], round: state.round + 1 };
}
