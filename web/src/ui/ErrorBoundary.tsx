import { Component, type ReactNode } from "react";
import { STORAGE_KEY } from "../plan/storage";

interface State {
  message: string | null;
}

/** Last line of defence: if the board fails to draw, say so and offer a fresh series instead of a blank page. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { message: null };

  static getDerivedStateFromError(error: unknown): State {
    return { message: error instanceof Error ? error.message : String(error) };
  }

  render() {
    if (this.state.message === null) return this.props.children;
    return (
      <div className="app">
        <div className="setup" role="alert">
          <h2>The board could not be drawn</h2>
          <p>The saved series has something Burnlist cannot read ({this.state.message}). Export is not possible from here.</p>
          <div className="game-actions">
            <button type="button" className="primary" onClick={() => { localStorage.removeItem(STORAGE_KEY); location.reload(); }}>
              Start a new series
            </button>
          </div>
        </div>
      </div>
    );
  }
}
