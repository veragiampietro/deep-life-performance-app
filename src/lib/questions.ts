// Draft wording, per step. Vera edits it in the structure doc; keep both in sync.
// Each step: one statement rated 1-5, one "pick one", one open question.
export type StepQuestions = { rate: string; pick: { q: string; options: string[] }; open: string }
const SIX = ['Self-regulation', 'Risk awareness', 'Adaptability', 'Communication', 'Trust', 'Judgement']

export const STEP_QUESTIONS: Record<number, StepQuestions> = {
  1: { rate: 'I could stay with discomfort without trying to escape it.', pick: { q: 'When discomfort rose, I first…', options: ['Held my breath', 'Fought it', 'Distracted myself', 'Slowed my breathing', 'Looked to the others'] }, open: 'What did your body tell you before your mind noticed?' },
  2: { rate: 'Since week 1, I noticed my breathing in a stressful moment.', pick: { q: 'Where does pressure show up in you first?', options: ['Chest', 'Stomach', 'Shoulders and jaw', 'Racing thoughts', 'I don’t notice it yet'] }, open: 'Describe one moment this week when you chose your reaction.' },
  3: { rate: 'I kept my commitment, even on days I didn’t feel like it.', pick: { q: 'What got in the way most?', options: ['Time', 'Energy', 'Forgetting', 'Doubt', 'Nothing did'] }, open: 'What did this mission teach you about your habits?' },
  4: { rate: 'I let my partner support me without needing to control.', pick: { q: 'In the pair I was mostly…', options: ['Leading', 'Following', 'Checking', 'Encouraging', 'Holding back'] }, open: 'What made it easier or harder to trust your partner?' },
  5: { rate: 'I took a small risk I would normally avoid.', pick: { q: 'My first reaction to this mission was…', options: ['Excitement', 'Resistance', 'Curiosity', 'Indifference', 'Worry'] }, open: 'What did you discover about yourself when you did it anyway?' },
  6: { rate: 'I can name what triggers my stress at work.', pick: { q: 'My biggest trigger right now is…', options: ['Uncertainty', 'Conflict', 'Time pressure', 'Being judged', 'Too many decisions'] }, open: 'What would you tell yourself in that moment now?' },
  7: { rate: 'I see a real change in how I handle pressure since week 1.', pick: { q: 'The skill that has grown most so far:', options: SIX }, open: 'What still pulls you back to old patterns?' },
  8: { rate: 'When my body wanted to stop, I could choose to stay calm.', pick: { q: 'In the water, my mind mostly…', options: ['Counted', 'Doubted', 'Went quiet', 'Competed', 'Panicked'] }, open: 'Where else in your life do you stop before your real limit?' },
  9: { rate: 'I asked for help or information before deciding.', pick: { q: 'When I didn’t know the answer, I…', options: ['Guessed', 'Waited', 'Asked', 'Researched', 'Delegated'] }, open: 'What did asking, or not asking, cost or give you?' },
  10: { rate: 'I spoke up when something was unclear or wrong.', pick: { q: 'When I disagree in a meeting, I usually…', options: ['Stay silent', 'Hint at it', 'Say it directly', 'Say it later, one to one', 'Ask a question'] }, open: 'Which conversation are you postponing, and why?' },
  11: { rate: 'I adapted when the plan didn’t work.', pick: { q: 'When the plan failed, I first…', options: ['Pushed harder', 'Stopped', 'Changed approach', 'Looked for someone to blame', 'Asked others'] }, open: 'What does flexibility look like for you, concretely?' },
  12: { rate: 'I trusted the rope, my partner and myself.', pick: { q: 'On the wall, fear felt like…', options: ['A wall', 'A signal', 'A challenge', 'Nothing', 'A voice'] }, open: 'What did you prove to yourself today?' },
  13: { rate: 'My personal mission was about something that truly matters to me.', pick: { q: 'What I needed most to complete it:', options: ['Discipline', 'Courage', 'Support', 'Clarity', 'Patience'] }, open: 'What will you keep doing after the programme?' },
  14: { rate: 'I make decisions with incomplete information without freezing.', pick: { q: 'Under pressure, my decision style is…', options: ['Fast and intuitive', 'Slow and careful', 'Looking for consensus', 'Avoiding the decision', 'It depends'] }, open: 'Which decision this month are you proud of?' },
  15: { rate: 'I know how to bring myself back to calm when it matters.', pick: { q: 'The skill I will lead with from now on:', options: SIX }, open: 'What is the limit you moved in these 12 weeks?' },
}

export const SKILL_PROMPTS: Record<string, string> = {
  'Self-regulation': 'Under pressure, I can calm my body and mind within a few breaths.',
  'Risk awareness': 'I notice risks early, without freezing or ignoring them.',
  'Adaptability': 'When plans change, I adjust quickly and keep going.',
  'Communication': 'I say what I think clearly, even when it is uncomfortable.',
  'Trust': 'I rely on my colleagues and let them rely on me.',
  'Judgement': 'I make sound decisions with incomplete information.',
}
