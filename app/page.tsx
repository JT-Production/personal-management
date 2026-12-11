"use client";

import { FormEvent, Suspense, useEffect, useMemo, useState } from "react";
import { getSupabaseBrowserClient } from "./lib/supabase/browser-clients";
import type { User } from "@supabase/supabase-js";

type Todo = {
  id: number;
  title: string;
  completed: boolean;
  group: "today" | "upcoming";
  dueDate: string | null;
};

type View = "all" | "today" | "upcoming" | "completed";
type TodoCategory = Todo["group"] | "past";

function getLocalDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getTodoCategory(todo: Todo, today: string): TodoCategory {
  if (!todo.dueDate) return todo.group;
  if (todo.dueDate > today) return "upcoming";
  if (todo.dueDate < today) return "past";
  return "today";
}

function formatDueDate(dueDate: string) {
  const [year, month, day] = dueDate.split("-").map(Number);
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(
    new Date(year, month - 1, day)
  );
}

const initialTodos: Todo[] = [
  { id: 1, title: "Review project proposal", completed: true, group: "today", dueDate: null },
  { id: 2, title: "Send the design files to Alex", completed: false, group: "today", dueDate: null },
  { id: 3, title: "Prepare notes for team sync", completed: false, group: "today", dueDate: null },
  { id: 4, title: "Plan next week’s priorities", completed: false, group: "upcoming", dueDate: null },
  { id: 5, title: "Update portfolio website", completed: false, group: "upcoming", dueDate: null },
];

const navigation: { id: View; label: string; icon: string }[] = [
  { id: "all", label: "All tasks", icon: "grid" },
  { id: "today", label: "Today", icon: "sun" },
  { id: "upcoming", label: "Upcoming", icon: "calendar" },
  { id: "completed", label: "Completed", icon: "check" },
];

function Icon({ name, size = 18 }: { name: string; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  switch (name) {
    case "grid":
      return <svg {...common}><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></svg>;
    case "sun":
      return <svg {...common}><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></svg>;
    case "calendar":
      return <svg {...common}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></svg>;
    case "check":
      return <svg {...common}><path d="m5 12 4 4L19 6" /><circle cx="12" cy="12" r="9" /></svg>;
    case "search":
      return <svg {...common}><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>;
    case "plus":
      return <svg {...common}><path d="M12 5v14M5 12h14" /></svg>;
    case "more":
      return <svg {...common}><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></svg>;
    case "sparkle":
      return <svg {...common}><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" /><path d="m19 14 1 2.5 2.5 1-2.5 1L19 21l-1-2.5-2.5-1 2.5-1L19 14Z" /></svg>;
    case "logout":
      return <svg {...common}><path d="M10 17l5-5-5-5m5 5H3" /><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></svg>;
    default:
      return null;
  }
}

function Brand({ light = false }: { light?: boolean }) {
  return (
    <div className={`brand${light ? " brand-light" : ""}`}>
      <span className="brand-mark"><Icon name="check" size={17} /></span>
      <span>daylist</span>
    </div>
  );
}

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="google-mark">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" transform="translate(4 4)" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6C44.4 37.97 46.98 31.9 46.98 24.55Z" transform="translate(0 0) scale(.92) translate(2 2)" />
      <path fill="#FBBC05" d="M10.53 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.19a23.9 23.9 0 0 0 0 21.56l7.98-6.19Z" transform="translate(4 4)" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.8l-7.73-6c-2.15 1.45-4.9 2.3-8.17 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" transform="translate(4 0) scale(.92) translate(2 0)" />
    </svg>
  );
}

function HomeContent() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [userName, setUserName] = useState("Jamie");
  const [todos, setTodos] = useState(initialTodos);
  const [activeView, setActiveView] = useState<View>("all");
  const [search, setSearch] = useState("");
  const [newTodo, setNewTodo] = useState("");
  const [newTodoDate, setNewTodoDate] = useState(getLocalDateString);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const supabase = useMemo(() => getSupabaseBrowserClient(), []);
  const [status, setStatus] = useState<{ kind: "error" | "success" | "info"; text: string } | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  // const {
  //   data: { user },
  // } = await supabase.auth.getUser();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
 

  const today = getLocalDateString();
  const todayTodos = todos.filter((todo) => {
    const category = getTodoCategory(todo, today);
    return category === "today" || (category === "past" && !todo.completed);
  });
  const completedToday = todayTodos.filter((todo) => todo.completed).length;
  const visibleTodos = useMemo(() => {
    const query = search.trim().toLowerCase();
    return todos.filter((todo) => {
      const category = getTodoCategory(todo, today);
      const matchesView =
        activeView === "all" ||
        (activeView === "completed"
          ? todo.completed
          : activeView === "today"
            ? category === "today" || (category === "past" && !todo.completed)
            : category === "upcoming");
      return matchesView && todo.title.toLowerCase().includes(query);
    });
  }, [activeView, search, todos, today]);



  const getAuthErrorMessage = (error: { message: string; code?: string }) => {
    const code = error.code?.toLowerCase();
    const message = error.message.toLowerCase();

    if (code === "invalid_credentials" || message.includes("invalid login credentials")) {
      return "Email or password is incorrect.";
    }
    if (code === "email_address_not_authorized" || message.includes("email not allowed")) {
      return "This email address is not allowed.";
    }
    if (code === "user_already_exists" || message.includes("already registered") || message.includes("already exists")) {
      return "An account with this email already exists.";
    }
    if (message.includes("password") && (message.includes("weak") || message.includes("at least") || message.includes("6"))) {
      return "Use at least 8 characters for your password.";
    }
    if (code === "email_not_confirmed" || message.includes("email not confirmed")) {
      return "Please confirm your email before signing in.";
    }
    if (message.includes("rate limit") || message.includes("too many")) {
      return "Too many attempts. Please wait a moment and try again.";
    }
    if (message.includes("network") || message.includes("fetch")) {
      return "Could not reach the server. Check your connection and try again.";
    }

    return error.message || "Something went wrong. Please try again.";
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus(null);
    setIsAuthLoading(true);

    try {
      if (isSignUp) {
        const { error, data } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              display_name: userName.trim(),
            },
          },
        });

        if (error) {
          setStatus({ kind: "error", text: getAuthErrorMessage(error) });
        } else if (data.session) {
          setCurrentUser(data.user ?? null);
          setIsAuthenticated(true);
          setStatus({ kind: "success", text: "Your account is ready." });
        } else {
          setStatus({ kind: "success", text: "Check your inbox to confirm your account." });
        }
      } else {
        const { error, data } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) {
          setStatus({ kind: "error", text: getAuthErrorMessage(error) });
        } else {
          setCurrentUser(data.user ?? null);
          setIsAuthenticated(true);
          setStatus({ kind: "success", text: "Signed in successfully." });
        }
      }
    } catch {
      setStatus({ kind: "error", text: "Could not complete sign-in. Please try again." });
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setStatus(null);
    setIsAuthLoading(true);

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}`,
      },
    });

    if (error) {
      setStatus({ kind: "error", text: getAuthErrorMessage(error) });
      setIsAuthLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    const normalizedEmail = email.trim();
    if (!normalizedEmail) {
      setStatus({ kind: "error", text: "Enter your email address first." });
      return;
    }

    setStatus(null);
    setIsAuthLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
      redirectTo: `${window.location.origin}`,
    });
    setIsAuthLoading(false);

    if (error) {
      setStatus({ kind: "error", text: getAuthErrorMessage(error) });
    } else {
      setStatus({ kind: "success", text: "Password reset instructions have been sent to your email." });
    }
  };

  const clearStatus = () => {
    if (status) setStatus(null);
  };

  const switchAuthMode = () => {
    setStatus(null);
    setIsSignUp((current) => !current);
  };



  useEffect(() => {
     const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, session)=> {
        setCurrentUser(session?.user ?? null);
        setIsAuthenticated(Boolean(session?.user));
      }
    );
 return ()=> {
      authListener?.subscription.unsubscribe();
    }
 
  }, [ supabase]);

  useEffect(() => {

       async function loadTodos() {
    const { data, error } = await supabase
      .from("todos")
      .select("id, title, completed, task_group, due_date, created_at")
      .eq("user_id", currentUser?.id ?? "")
      .order("created_at", { ascending: false });

    if (error) {
      setStatus({ kind: "error", text: error.message });
      return;
    }

    setTodos(
      (data ?? []).map((todo: {
        id: number;
        title: string;
        completed: boolean;
        task_group: Todo["group"];
        due_date: string | null;
      }) => ({
        id: todo?.id,
        title: todo.title,
        completed: todo.completed,
        group: todo.task_group,
        dueDate: todo.due_date,
      }))
    );
  }

  void loadTodos();
   
  },[currentUser, supabase])


  const signOut = async () => {
    setStatus(null);
    const { error } = await supabase.auth.signOut();  

    if (error) {
      setStatus({ kind: "error", text: `Could not sign out. ${getAuthErrorMessage(error)}` });
    } else {
      setCurrentUser(null);
      setIsAuthenticated(false);
      setStatus({ kind: "success", text: "Signed out successfully." });
    }
  };

 async function addTodo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = newTodo.trim();
    if (!title) return;
    if (!newTodoDate) return;
    if (!currentUser) {
      setStatus({ kind: "error", text: "Sign in to add a task." });
      return;
    }

    const group = newTodoDate > today ? "upcoming" : "today";
    const temporaryId = -Date.now();
    const optimisticTodo: Todo = {
      id: temporaryId,
      title,
      completed: false,
      group,
      dueDate: newTodoDate,
    };

    setTodos((current) => [optimisticTodo, ...current]);
    setNewTodo("");
    setStatus(null);

    const { data, error } = await supabase
      .from("todos")
      .insert({ user_id: currentUser.id, title, task_group: group, due_date: newTodoDate } as never)
      .select("id, title, completed, task_group, due_date")
      .single();

    if (error || !data) {
      setTodos((current) => current.filter((todo) => todo.id !== temporaryId));
      setNewTodo(title);
      setStatus({ kind: "error", text: error?.message ?? "Could not save the task." });
      return;
    }

    const savedTodo = data as {
      id: number;
      title: string;
      completed: boolean;
      task_group: Todo["group"];
      due_date: string | null;
    };
    setTodos((current) =>
      current.map((todo) =>
        todo.id === temporaryId
          ? {
              id: savedTodo.id,
              title: savedTodo.title,
              completed: savedTodo.completed,
              group: savedTodo.task_group,
              dueDate: savedTodo.due_date,
            }
          : todo
      )
    );
  }

  async function toggleTodo(todo: Todo) {
  if (!currentUser) return;

  const completed = !todo.completed;
  const { error } = await supabase
    .from("todos")
    .update({ completed } as never)
    .eq("id", todo.id)
    .eq("user_id", currentUser.id);

  if (error) {
    setStatus({ kind: "error", text: error.message });
    return;
  }

  setTodos((items) =>
    items.map((item) => item.id === todo.id ? { ...item, completed } : item)
  );
}

async function deleteTodo(todo: Todo) {
  if (!currentUser) return;
  
  setTodos((items) => items.filter((item) => item.id !== todo.id));

  const { error } = await supabase
    .from("todos")
    .delete()
    .eq("id", todo.id)
    .eq("user_id", currentUser.id);

  if (error) {
    setTodos((items) => [...items, todo]);
    setStatus({ kind: "error", text: `Could not delete the task. ${error.message}` });
    return;
  }

}

  if (!currentUser && !isAuthenticated) {
    return (
      <main className="auth-page">
        <section className="auth-story">
          <div className="story-top"><Brand light /><span className="story-pill">A little more focus, every day</span></div>
          <div className="story-content">
            <p className="eyebrow"><span className="eyebrow-dot" /> YOUR DAY, WITH ROOM TO BREATHE</p>
            <h1>Make space for<br />what <span>matters.</span></h1>
            <p className="story-copy">A calmer way to organize your day. Capture the little things, focus on the big ones, and feel good about what you get done.</p>
            <div className="preview-card">
              <div className="preview-head">
                <div><span className="preview-kicker">MONDAY, OCTOBER 21</span><h2>A good day starts here.</h2></div>
                <div className="preview-sun"><Icon name="sun" size={18} /></div>
              </div>
              <div className="preview-progress"><span style={{ width: "62%" }} /></div>
              <div className="preview-progress-label"><span>Today’s progress</span><strong>3 of 5 done</strong></div>
              <div className="preview-task done"><span className="preview-check">✓</span><span>Make a little time for yourself</span></div>
              <div className="preview-task"><span className="preview-empty" /><span>Write down what’s on your mind</span></div>
              <div className="preview-task"><span className="preview-empty" /><span>Take it one thing at a time</span></div>
            </div>
          </div>
          <div className="story-foot"><span>Thoughtful planning, without the pressure.</span><span>© 2025 daylist</span></div>
        </section>

        <section className="auth-panel">
          <div className="auth-mobile-brand"><Brand /></div>
          <div className="auth-box">
            <div className="auth-heading">
              <p className="auth-overline">{isSignUp ? "A FRESH START" : "WELCOME BACK"}</p>
              <h2>{isSignUp ? "Create your account" : "Good to see you."}</h2>
              <p>{isSignUp ? "Start making room for what matters." : "Let’s make today feel a little lighter."}</p>
            </div>
            <button type="button" className="google-button" onClick={handleGoogleSignIn} disabled={isAuthLoading}>
              <GoogleMark /> {isAuthLoading ? "Connecting..." : "Continue with Google"}
            </button>
            <div className="auth-divider"><span /> <span>or continue with email</span> <span /></div>
            <form className="auth-form" onSubmit={handleSubmit}>
              {isSignUp && (
                <label className="field">
                  <span>Your name</span>
                  <input name="name" type="text" placeholder="Jamie Parker" value={userName} onChange={(e) => { setUserName(e.target.value); clearStatus(); }} autoComplete="name" required />
                </label>
              )}
              <label className="field">
                <span>Email address</span>
                <input name="email" type="email" placeholder="you@example.com" value={email} onChange={(e) => { setEmail(e.target.value); clearStatus(); }} autoComplete="email" required />
              </label>
              <label className="field">
                <span>Password</span>
                <input name="password" type="password" placeholder="At least 8 characters" value={password} onChange={(e) => { setPassword(e.target.value); clearStatus(); }} autoComplete={isSignUp ? "new-password" : "current-password"} minLength={8} required />
              </label>
              {!isSignUp && <button className="forgot-link" type="button" onClick={handleForgotPassword} disabled={isAuthLoading}>Forgot password?</button>}
              <button className="primary-button auth-submit" type="submit" disabled={isAuthLoading}>
                {isAuthLoading ? "Please wait..." : isSignUp ? "Create account" : "Sign in"} <span aria-hidden="true">→</span>
              </button>
              {status && (
                <p className={`status-message status-${status.kind}`} role={status.kind === "error" ? "alert" : "status"} aria-live="polite">
                  {status.text}
                </p>
              )}
            </form>
            <p className="auth-switch">
              {isSignUp ? "Already have an account?" : "New to daylist?"}{" "}
              <button type="button" onClick={switchAuthMode}>{isSignUp ? "Sign in" : "Create an account"}</button>
            </p>
          </div>
          <div className="auth-legal">By continuing, you agree to our <a href="#terms">Terms</a> and <a href="#privacy">Privacy Policy</a>.</div>
        </section>
      </main>
    );
  }

  const firstName = userName.split(" ")[0] || "Jamie";
  const profileName =
    typeof currentUser?.user_metadata?.display_name === "string"
      ? currentUser.user_metadata.display_name
      : currentUser?.email?.split("@")[0] || firstName;
  const pageTitle = activeView === "all" ? "All tasks" : navigation.find((item) => item.id === activeView)?.label;
  const dateLabel = today
    ? new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric" }).format(
        new Date(`${today}T00:00:00`)
      )
    : "";

  return (
    <main className="dashboard">
      <aside className="sidebar">
        <div className="sidebar-brand"><Brand /></div>
        <div className="sidebar-label">WORKSPACE</div>
        <nav className="sidebar-nav" aria-label="Task views">
          {navigation.map((item) => (
            <button key={item.id} className={`nav-item${activeView === item.id ? " active" : ""}`} onClick={() => setActiveView(item.id)}>
              <Icon name={item.icon} size={18} /><span>{item.label}</span>
              {item.id === "today" && <span className="nav-count">{todayTodos.length}</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-tip"><div className="tip-icon"><Icon name="sparkle" size={17} /></div><strong>Small steps count.</strong><p>You’re doing better than you think. Keep going.</p></div>
          <div className="profile-row">
            <div className="avatar">{profileName.charAt(0).toUpperCase()}</div>
            <div className="profile-copy"><strong>{profileName}</strong><span>Free plan</span></div>
            <button className="icon-button logout-button" aria-label="Sign out" onClick={() => signOut()}><Icon name="logout" size={18} /></button>
          </div>
        </div>
      </aside>

      <section className="dashboard-main">
        <header className="dashboard-header">
          <div className="mobile-brand"><Brand /></div>
          <div className="date-label">{dateLabel}</div>
          <label className="search-box"><Icon name="search" size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search tasks..." aria-label="Search tasks" /><kbd>⌘ K</kbd></label>
          <button className="avatar header-avatar" aria-label={`Signed in as ${profileName}`}>{profileName.charAt(0).toUpperCase()}</button>
        </header>

        <div className="task-content">
          {status && (
            <p className={`status-message dashboard-status status-${status.kind}`} role={status.kind === "error" ? "alert" : "status"} aria-live="polite">
              {status.text}
            </p>
          )}
          <div className="welcome-line"><span className="welcome-sparkle">✳</span> A FRESH START, EVERY DAY</div>
          <div className="tasks-title-row">
            <div><h1>{activeView === "today" ? "Today’s focus" : pageTitle}</h1><p>{activeView === "today" ? "One thing at a time. You’ve got this." : "A little progress adds up to a lot."}</p></div>
            <span className="task-date-chip"><Icon name="calendar" size={15} /> {dateLabel}</span>
          </div>

          <section className="daily-card">
            <div className="daily-card-copy"><div className="daily-card-label"><Icon name="sun" size={16} /> YOUR DAILY RHYTHM</div><h2>You’re finding your flow.</h2><p>{completedToday} of {todayTodos.length} tasks done today. Keep that gentle momentum going.</p></div>
            <div className="daily-chart" aria-label={`${completedToday} of ${todayTodos.length} tasks completed`}>
              <div className="chart-ring"><span><strong>{todayTodos.length ? Math.round((completedToday / todayTodos.length) * 100) : 0}%</strong><small>done</small></span></div>
              <span className="chart-caption">TODAY</span>
            </div>
            <span className="daily-decoration decoration-one" /><span className="daily-decoration decoration-two" />
          </section>

          <div className="list-heading"><div><h2>{activeView === "all" ? "Your tasks" : pageTitle}</h2><span>{visibleTodos.length} {visibleTodos.length === 1 ? "task" : "tasks"}</span></div><button className="subtle-button"><Icon name="more" size={19} /><span className="sr-only">More task options</span></button></div>
          <form className="add-task" onSubmit={addTodo}>
            <Icon name="plus" size={19} />
            <input value={newTodo} onChange={(event) => setNewTodo(event.target.value)} placeholder="Add a task..." aria-label="New task" />
            <input
              type="date"
              value={newTodoDate}
              onChange={(event) => setNewTodoDate(event.target.value)}
              aria-label="Task date"
              required
            />
            <button type="submit" disabled={!newTodo.trim() || !newTodoDate}>Add task <span>↵</span></button>
          </form>

          <div className="todo-list">
            {visibleTodos.map((todo) => {
              const category = getTodoCategory(todo, today);
              const tagClass =
                category === "past" ? (todo.completed ? "completed" : "overdue") : category;
              const tagLabel =
                category === "past"
                  ? todo.completed ? "Completed" : "Past task"
                  : category === "today" ? "Today" : "Upcoming";

              return (
              <div className={`todo-item${todo.completed ? " todo-completed" : ""}`} key={todo.id}>
                <button className={`todo-check${todo.completed ? " checked" : ""}`} aria-label={todo.completed ? `Mark ${todo.title} incomplete` : `Complete ${todo.title}`} onClick={() => toggleTodo(todo)}>{todo.completed && <span>✓</span>}</button>
                <span className="todo-title">{todo.title}</span>
                {todo.dueDate && <time className="todo-due-date" dateTime={todo.dueDate}>{formatDueDate(todo.dueDate)}</time>}
                <span className={`todo-tag ${tagClass}`}>{tagLabel}</span>
                <button className="delete-task" aria-label={`Delete ${todo.title}`} onClick={() => deleteTodo(todo)}>×</button>
              </div>
              );
            })}
            {visibleTodos.length === 0 && <div className="empty-state"><span className="empty-icon"><Icon name="check" size={22} /></span><strong>Nothing on your list right now.</strong><p>Add a task above and take it one step at a time.</p></div>}
          </div>
          <p className="gentle-reminder"><Icon name="sparkle" size={15} /> You don’t have to do it all. Just the next thing.</p>
        </div>
      </section>
    </main>
  );
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <main className="auth-page" aria-busy="true">
          <section className="auth-panel">
            <p className="status-message status-info">Getting your day ready...</p>
          </section>
        </main>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
