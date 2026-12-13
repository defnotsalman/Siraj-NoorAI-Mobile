import { Component } from "react";

export default class ErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { hasError: false }; }
  static getDerivedStateFromError() { return { hasError: true }; }
  componentDidCatch(error) { console.error("ErrorBoundary:", error); }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-[60vh] flex-col items-center justify-center gap-4 p-6 text-center">
          <p className="text-lg font-semibold">Oops! Kuch ghalat ho gaya.</p>
          <p className="text-sm opacity-80">Page dobara load kar ke dekho.</p>
          <button className="rounded-full bg-amber-500 px-6 py-3 font-bold text-slate-900" onClick={() => window.location.reload()}>Dobara try karo</button>
        </div>
      );
    }
    return this.props.children;
  }
}
