import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  message: string
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary:', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="merge-page">
          <main className="merge-main">
            <div className="merge-container">
              <div className="merge-content" style={{ textAlign: 'center' }}>
                <h1 style={{ fontSize: 22, marginBottom: 8 }}>Something went wrong</h1>
                <p style={{ color: '#686d76', marginBottom: 18 }}>{this.state.message}</p>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => window.location.reload()}
                >
                  Reload Page
                </button>
              </div>
            </div>
          </main>
        </div>
      )
    }
    return this.props.children
  }
}
