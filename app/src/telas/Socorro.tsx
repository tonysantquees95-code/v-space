import { Component, type ReactNode } from "react";
import { motor } from "../motor";

/** Se a tela quebrar, em vez de ficar preta mostra como tentar de novo ou voltar ao launcher anterior. */
export class Socorro extends Component<{ children: ReactNode }, { quebrou: boolean }> {
  state = { quebrou: false };
  static getDerivedStateFromError() { return { quebrou: true }; }
  render() {
    if (!this.state.quebrou) return this.props.children;
    return (
      <div role="alert" className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-4 bg-fundo p-6 text-center">
        <h1 className="text-2xl font-extrabold">O V-Space teve um problema</h1>
        <p className="max-w-sm text-suave">Seus apps e o seu layout continuam guardados.</p>
        <button type="button" onClick={() => window.location.reload()} className="min-h-12 w-full max-w-xs rounded-xl bg-neon font-extrabold text-[#04121c]">Tentar de novo</button>
        <button type="button" onClick={() => void motor.abrirAjustesInicio()} className="min-h-12 w-full max-w-xs rounded-xl border border-borda">Voltar ao launcher anterior</button>
      </div>
    );
  }
}
