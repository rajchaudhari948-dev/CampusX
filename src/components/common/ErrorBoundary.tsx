import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui'

interface ErrorBoundaryProps {
  children: ReactNode
  fallbackTitle?: string
}

interface ErrorBoundaryState {
  hasError: boolean
  errorMessage: string
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected rendering error occurred.',
    }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[CAMPUSX ErrorBoundary]', error, info.componentStack)
  }

  private handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' })
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="mx-auto my-10 max-w-xl border-2 border-charcoal bg-ivory p-6 sm:p-8"
        >
          <div className="mb-3 flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-forest">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            <span>RUNTIME_BOUNDARY</span>
          </div>
          <h2 className="font-heading text-xl font-bold text-charcoal">
            {this.props.fallbackTitle ?? 'This module encountered an error'}
          </h2>
          <p className="mt-2 border-l-2 border-forest pl-3 text-sm text-charcoal/80">
            {this.state.errorMessage}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button variant="primary" size="sm" onClick={this.handleReset}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry module
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.location.assign('/')}
            >
              Return home
            </Button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
