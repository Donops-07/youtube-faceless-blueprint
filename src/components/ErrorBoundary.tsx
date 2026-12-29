import React from 'react';
import {AbsoluteFill, cancelRender} from 'remotion';
import {THEME} from '../config/theme';

interface ErrorBoundaryProps {
  readonly children: React.ReactNode;
}

interface ErrorBoundaryState {
  readonly errorMessage: string | null;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public override state: ErrorBoundaryState = {
    errorMessage: null,
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      errorMessage: error instanceof Error ? error.message : 'Unknown rendering error',
    };
  }

  public override componentDidCatch(error: Error): void {
    cancelRender(error);
  }

  public override render(): React.ReactNode {
    if (this.state.errorMessage !== null) {
      return (
        <AbsoluteFill
          role="alert"
          style={{
            backgroundColor: THEME.colors.background,
            color: THEME.colors.textPrimary,
            fontFamily: THEME.fonts.mono,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 64,
            textAlign: 'center',
          }}
        >
          <div>
            <h1 style={{fontSize: 36, color: THEME.colors.goldAccent, marginBottom: 16}}>
              COMPOSITION RENDER ERROR
            </h1>
            <p style={{fontSize: 22, color: THEME.colors.textSecondary}}>{this.state.errorMessage}</p>
          </div>
        </AbsoluteFill>
      );
    }

    return this.props.children;
  }
}
