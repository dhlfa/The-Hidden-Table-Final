import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

/**
 * Themed fallback for uncaught render errors. Kept dependency-free (no router, no
 * hooks) so it can never itself throw while the app is already in a broken state.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[HiddenTable] Unhandled render error:', error, info.componentStack);
  }

  handleReset = () => {
    this.setState({ hasError: false });
    window.location.href = import.meta.env.BASE_URL || '/';
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem',
          textAlign: 'center',
          background: 'linear-gradient(135deg, #0E1426 0%, #151C2E 50%, #0E1426 100%)',
          color: '#F5F0E6',
          fontFamily: 'Cormorant Garamond, serif',
        }}
      >
        <div style={{ fontSize: '2rem', marginBottom: '1rem', color: 'rgba(200,167,91,0.6)' }}>✦</div>
        <h1 style={{ fontFamily: 'Cinzel, serif', fontSize: '1.5rem', marginBottom: '0.75rem' }}>
          Sang Penjaga Kehilangan Alurnya
        </h1>
        <p style={{ fontStyle: 'italic', color: 'rgba(245,240,230,0.7)', maxWidth: 420, marginBottom: '1.5rem' }}>
          Terjadi kesalahan yang tidak terduga. Data pembacaan dan jurnal Anda tetap aman
          secara lokal. Coba muat ulang halaman untuk melanjutkan.
        </p>
        <button
          onClick={this.handleReset}
          style={{
            fontFamily: 'Inter, sans-serif',
            fontSize: '0.875rem',
            padding: '0.6rem 1.5rem',
            borderRadius: '9999px',
            border: '1px solid rgba(200,167,91,0.4)',
            background: 'rgba(200,167,91,0.12)',
            color: '#F5F0E6',
            cursor: 'pointer',
          }}
        >
          Kembali ke Beranda
        </button>
      </div>
    );
  }
}
