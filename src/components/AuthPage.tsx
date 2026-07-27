"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { createInitialState, normalizeState, storageKey } from "@/lib/pathfinder-data";
import type { AuthUser, PathfinderState, UserRole } from "@/types/pathfinder";

type Props = {
  mode: "login" | "register";
};

function loadState(): PathfinderState {
  const saved = window.localStorage.getItem(storageKey);
  return saved ? normalizeState(JSON.parse(saved) as PathfinderState) : createInitialState();
}

function landingFor(role: UserRole) {
  return role === "admin" ? "/admin" : "/app";
}

export function AuthPage({ mode }: Props) {
  const router = useRouter();
  const [state, setState] = useState<PathfinderState | null>(null);
  const [role, setRole] = useState<UserRole>("client");
  const [name, setName] = useState("");
  const [email, setEmail] = useState(mode === "login" ? "client@pathfinder.local" : "");
  const [password, setPassword] = useState(mode === "login" ? "client123" : "");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const loaded = loadState();
    setState(loaded);
    window.localStorage.setItem(storageKey, JSON.stringify(loaded));
  }, []);

  function persist(next: PathfinderState) {
    setState(next);
    window.localStorage.setItem(storageKey, JSON.stringify(next));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!state) return;

    if (mode === "login") {
      const user = state.users.find(
        (item) => item.email.toLowerCase() === email.toLowerCase().trim() && item.password === password
      );
      if (!user) {
        setMessage("账号或密码不正确。默认用户：client@pathfinder.local / client123；管理员：admin@pathfinder.local / admin123。");
        return;
      }
      const next = { ...state, activeSession: { userId: user.id, startedAt: new Date().toISOString() } };
      persist(next);
      router.replace(landingFor(user.role));
      return;
    }

    if (!name.trim() || !email.trim() || password.length < 6) {
      setMessage("请填写姓名、邮箱，并设置至少 6 位密码。");
      return;
    }
    if (state.users.some((user) => user.email.toLowerCase() === email.toLowerCase().trim())) {
      setMessage("这个邮箱已经注册，请直接登录。");
      return;
    }

    const userId = crypto.randomUUID();
    const clientId = crypto.randomUUID();
    const user: AuthUser = {
      id: userId,
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      role,
      clientId: role === "client" ? clientId : undefined,
      createdAt: new Date().toISOString()
    };
    const next: PathfinderState = {
      ...state,
      activeSession: { userId, startedAt: new Date().toISOString() },
      users: [...state.users, user]
    };

    if (role === "client") {
      next.clients = [
        ...state.clients,
        {
          id: clientId,
          userId,
          code: `P${String(state.clients.length + 1).padStart(3, "0")}`,
          name: user.name,
          createdAt: new Date().toISOString(),
          answers: {},
          reports: []
        }
      ];
      next.activeClientId = clientId;
    }

    persist(next);
    router.replace(landingFor(role));
  }

  return (
    <main className="auth-shell">
      <section className="auth-panel">
        <div className="brand auth-brand">
          <div className="brand-mark">P</div>
          <div>
            <p className="eyebrow">Pathfinder V1</p>
            <h1>{mode === "login" ? "登录工作台" : "创建账号"}</h1>
          </div>
        </div>

        <form className="auth-form" onSubmit={submit}>
          {mode === "register" && (
            <>
              <label>
                姓名
                <input value={name} onChange={(event) => setName(event.target.value)} placeholder="请输入姓名" />
              </label>
              <label>
                角色
                <select value={role} onChange={(event) => setRole(event.target.value as UserRole)}>
                  <option value="client">用户 Client</option>
                  <option value="admin">管理员 Admin</option>
                </select>
              </label>
            </>
          )}
          <label>
            邮箱
            <input value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" />
          </label>
          <label>
            密码
            <input
              value={password}
              type="password"
              onChange={(event) => setPassword(event.target.value)}
              placeholder="至少 6 位"
            />
          </label>
          {message && <p className="form-message">{message}</p>}
          <button className="primary-button" type="submit">
            {mode === "login" ? "登录" : "注册并进入"}
          </button>
        </form>

        <div className="auth-footer">
          {mode === "login" ? (
            <span>
              还没有账号？<Link href="/register">注册</Link>
            </span>
          ) : (
            <span>
              已有账号？<Link href="/login">登录</Link>
            </span>
          )}
          <p>本阶段为本地认证原型，第二阶段会升级为数据库和服务端安全认证。</p>
        </div>
      </section>
    </main>
  );
}
