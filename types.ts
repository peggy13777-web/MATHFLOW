
export interface MathProblem {
  id: string;
  title: string;
  statement: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  category: 'Algebra' | 'Calculus' | 'Geometry' | 'Statistics';
}

export interface SolverStep {
  id: string;
  content: string;
  timestamp: number;
  duration: number; // ms spent on this step
  status: 'pending' | 'correct' | 'error' | 'unsure';
  aiObservation?: string;
}

export interface AIAnalysis {
  thoughtProcess: string;
  heuristicQuestion: string;
  detectedHesitation: boolean;
  errorAttribution?: {
    type: string;
    description: string;
    suggestion: string;
  };
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
}
