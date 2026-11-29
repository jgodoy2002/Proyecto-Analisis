export type Solver<Input, Output> = (input: Input) => Output

export type Measurement<Result> =
  | { status: 'ok'; elapsedMs: number; result: Result }
  | { status: 'error'; elapsedMs: number; message: string }
