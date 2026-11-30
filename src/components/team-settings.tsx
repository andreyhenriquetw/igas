"use client";

import { startTransition, useState, ViewTransition, type FormEvent } from "react";
import { CheckCircle2, Trash2, UserPlus, UsersRound } from "lucide-react";
import type { TeamMemberDto } from "@/types/calendar";

export function TeamSettings({ initialUsers }: { initialUsers: TeamMemberDto[] }) {
  const [users, setUsers] = useState(initialUsers);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const payload = {
      name: String(form.get("name") ?? ""),
      email: String(form.get("email") ?? "").trim().toLowerCase(),
      password: String(form.get("password") ?? ""),
    };

    try {
      const response = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Não foi possível criar o acesso.");
      startTransition(() => {
        setUsers((current) => [...current, result.user as TeamMemberDto]);
      });
      setSuccess(`Acesso de ${result.user.name} criado.`);
      formElement.reset();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Não foi possível criar o acesso.");
    } finally {
      setLoading(false);
    }
  }

  async function removeMember(member: TeamMemberDto) {
    if (!window.confirm(`Remover o acesso de ${member.name}?`)) return;

    setError("");
    setSuccess("");
    setRemovingId(member.id);
    try {
      const response = await fetch(`/api/users/${encodeURIComponent(member.id)}`, {
        method: "DELETE",
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Não foi possível remover o membro.");
      startTransition(() => {
        setUsers((current) => current.filter((user) => user.id !== member.id));
      });
      setSuccess(`O acesso de ${member.name} foi removido.`);
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : "Não foi possível remover o membro.");
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <div className="team-layout">
      <section className="settings-card">
        <div className="section-title"><UsersRound size={19} /><div><h2>Contas com acesso</h2><p>Uma conta individual para cada pessoa.</p></div></div>
        <div className="team-list">
          {users.map((user, index) => (
            <ViewTransition
              key={user.id}
              name={`team-member-${user.id}`}
              enter={`dashboard-item-enter-${Math.min(index, 4)}`}
              exit="dashboard-item-exit"
              update="dashboard-item-move"
              default="none"
            >
            <div className="team-member">
              <span className="avatar">{user.name.slice(0, 1).toUpperCase()}</span>
              <span><strong>{user.name}</strong><small>{user.email}</small></span>
              <span className={`role-pill ${user.role === "OWNER" ? "owner" : ""}`}>{user.role === "OWNER" ? "Proprietário" : "Equipe"}</span>
              {user.role !== "OWNER" && (
                <button
                  className="icon-button remove-member-button"
                  type="button"
                  disabled={removingId === user.id}
                  onClick={() => void removeMember(user)}
                  aria-label={`Remover ${user.name} da equipe`}
                  title="Remover membro"
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>
            </ViewTransition>
          ))}
        </div>
      </section>

      <section className="settings-card">
        <div className="section-title"><UserPlus size={19} /><div><h2>Cadastrar pessoa</h2><p>Crie um acesso individual para Dendes ou outra pessoa.</p></div></div>
        <form className="form-stack" onSubmit={submit}>
          <label className="field"><span>Nome</span><input name="name" autoComplete="name" maxLength={120} onInput={(event) => { event.currentTarget.value = event.currentTarget.value.toLocaleUpperCase("pt-BR"); }} required /></label>
          <label className="field"><span>E-mail</span><input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
          <label className="field"><span>Senha inicial</span><input name="password" type="password" autoComplete="new-password" minLength={6} maxLength={128} required /><small>Use pelo menos 6 caracteres e compartilhe por um canal seguro.</small></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          {success && <p className="success-message"><CheckCircle2 size={16} /> {success}</p>}
          <button className="button button-primary" type="submit" disabled={loading}>{loading ? "Criando acesso…" : "Criar acesso"}</button>
        </form>
      </section>
    </div>
  );
}
