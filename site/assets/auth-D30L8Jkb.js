// Страницы входа вебси: /login, /signup и /login/link.
// Отдельный чанк, который router-D-Gsj5Ag.js подгружает лениво (экспорты LoginPage, SignupPage, LinkPage).
// Собран на тех же модулях, что и остальной сайт: кнопка, поле, логотип, переключатель темы, хуки авторизации.
import { n as jsxRuntime, o as toESM, r as requireReact } from "./createLucideIcon-h-E1Ti3U.js";
import { t as Link, a as Navigate, i as useSearchParams } from "./lib-Cat-Z0uz.js";
import { c as cn, t as Button } from "./button-CzOmRe3F.js";
import { n as Input, t as Label } from "./label-CNg1QW07.js";
import { t as Logo } from "./logo-C36v65--.js";
import { t as ThemeToggle } from "./theme-toggle-CzKIkFWw.js";
import { t as brand } from "./brand-BUdzrUta.js";
import { t as ApiError } from "./api-B442nFDa.js";
import {
  l as useMe,
  s as useLogin,
  f as useSignup,
  r as useEmailStart,
  n as useEmailCode,
  a as useLinkInspect,
  i as useLinkConfirm,
  o as useLinkResend,
} from "./use-auth-bgJ2huUQ.js";

const React = toESM(requireReact(), 1);
const { jsx, jsxs, Fragment } = jsxRuntime();
const { useEffect, useId, useState } = React;

const RESEND_COOLDOWN_S = 30;
const linkClass = "underline underline-offset-4 hover:no-underline";
const quietButtonClass =
  "inline-flex min-h-11 items-center justify-center rounded-md px-2 text-sm text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50";

// Только внутренние пути: «/app», «/app/billing?plan=pro». Внешние и «//host» отбрасываем.
function safeNext(raw) {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return "/app";
  return raw;
}

function errorText(error, fallback) {
  if (error instanceof ApiError) {
    if (error.status === 429) return "Слишком много попыток. Подожди минуту и попробуй снова.";
    if (error.fields?.email) return "Проверь адрес почты.";
    if (error.fields?.password) return "Пароль должен быть не короче 8 символов.";
  }
  return fallback;
}

function useTitle(title) {
  useEffect(() => {
    document.title = `${title} – ${brand.name}`;
  }, [title]);
}

function AuthLayout({ children }) {
  return jsxs("div", {
    className: "flex min-h-dvh flex-col",
    children: [
      jsxs("header", {
        className: "flex items-center justify-between px-4 py-3 sm:px-6",
        children: [
          jsx(Link, {
            to: "/",
            "aria-label": `${brand.name} — главная`,
            className: "flex min-h-11 items-center rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
            children: jsx(Logo, { decorative: true }),
          }),
          jsx(ThemeToggle, {}),
        ],
      }),
      jsx("main", {
        id: "main",
        className: "flex flex-1 items-center justify-center px-4 pt-8 pb-16",
        children: jsx("div", { className: "w-full max-w-sm", children }),
      }),
      jsxs("footer", {
        className: "px-4 pb-[max(2.5rem,env(safe-area-inset-bottom))] text-center text-sm text-pretty text-muted-foreground",
        children: [
          "Продолжая, ты соглашаешься с ",
          jsx(Link, { to: "/terms", className: linkClass, children: "Условиями" }),
          " и ",
          jsx(Link, { to: "/privacy", className: linkClass, children: "Политикой конфиденциальности" }),
          ".",
        ],
      }),
    ],
  });
}

function Heading({ title, children }) {
  return jsxs(Fragment, {
    children: [
      jsx("h1", { className: "text-3xl font-semibold tracking-tight text-balance", children: title }),
      children && jsx("p", { className: "mt-3 text-lg leading-relaxed text-pretty text-muted-foreground", children }),
    ],
  });
}

function FormError({ children }) {
  return jsx("p", {
    role: "alert",
    "aria-live": "polite",
    className: cn("text-sm text-destructive", !children && "sr-only"),
    children: children || "",
  });
}

function Field({ label, hint, ...inputProps }) {
  const id = useId();
  return jsxs("div", {
    className: "grid gap-2",
    children: [
      jsx(Label, { htmlFor: id, children: label }),
      jsx(Input, { id, className: "h-11 text-base sm:h-11 md:text-base", ...inputProps }),
      hint && jsx("p", { className: "text-sm text-muted-foreground", children: hint }),
    ],
  });
}

const COPY = {
  login: {
    title: `Вход в ${brand.name}`,
    lead: "Введи почту — пришлём ссылку для входа. Впервые здесь? По этой же ссылке создастся аккаунт.",
    passwordToggle: "Войти по паролю",
    passwordTitle: `Вход в ${brand.name}`,
    passwordSubmit: "Войти",
    passwordAutocomplete: "current-password",
  },
  signup: {
    title: `Регистрация в ${brand.name}`,
    lead: "Введи почту — пришлём ссылку, по ней создастся аккаунт. Если аккаунт уже есть, ссылка просто выполнит вход.",
    passwordToggle: "Зарегистрироваться с паролем",
    passwordTitle: `Регистрация в ${brand.name}`,
    passwordSubmit: "Создать аккаунт",
    passwordAutocomplete: "new-password",
  },
};

function AuthPage({ mode }) {
  const copy = COPY[mode];
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));
  const me = useMe();
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [step, setStep] = useState("email"); // email | password | sent
  useTitle(mode === "signup" ? "Регистрация" : "Вход");

  if (me.data) return jsx(Navigate, { to: next, replace: true });

  return jsx(AuthLayout, {
    children:
      step === "sent"
        ? jsx(SentStep, { email, next, onChangeEmail: () => setStep("email") })
        : step === "password"
          ? jsx(PasswordStep, { mode, copy, email, setEmail, onUseLink: () => setStep("email") })
          : jsx(EmailStep, { mode, copy, email, setEmail, next, onSent: () => setStep("sent"), onUsePassword: () => setStep("password") }),
  });
}

function EmailStep({ mode, copy, email, setEmail, next, onSent, onUsePassword }) {
  const start = useEmailStart();
  const [error, setError] = useState(null);
  const submit = event => {
    event.preventDefault();
    setError(null);
    start.mutate(
      { email: email.trim(), next, intent: mode },
      { onSuccess: onSent, onError: e => setError(errorText(e, "Не получилось отправить письмо. Попробуй ещё раз.")) },
    );
  };
  return jsxs(Fragment, {
    children: [
      jsx(Heading, { title: copy.title, children: copy.lead }),
      jsxs("form", {
        className: "mt-8 grid gap-4",
        onSubmit: submit,
        noValidate: false,
        children: [
          jsx(Field, {
            label: "Почта",
            type: "email",
            name: "email",
            autoComplete: "email",
            inputMode: "email",
            placeholder: "you@agency.ru",
            required: true,
            autoFocus: true,
            value: email,
            onChange: e => setEmail(e.target.value),
            "aria-invalid": error ? true : void 0,
          }),
          jsx(FormError, { children: error }),
          jsx(Button, { type: "submit", className: "h-11 w-full text-[15px] sm:h-11", loading: start.isPending, children: "Прислать ссылку для входа" }),
        ],
      }),
      jsx("div", {
        className: "mt-6 text-center",
        children: jsx("button", { type: "button", className: quietButtonClass, onClick: onUsePassword, children: copy.passwordToggle }),
      }),
      mode === "signup" &&
        jsxs("p", {
          className: "mt-2 text-center text-sm text-muted-foreground",
          children: ["Уже есть аккаунт? ", jsx(Link, { to: `/login?next=${encodeURIComponent(next)}`, className: linkClass, children: "Войти" })],
        }),
    ],
  });
}

function PasswordStep({ mode, copy, email, setEmail, onUseLink }) {
  const login = useLogin();
  const signup = useSignup();
  const action = mode === "signup" ? signup : login;
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const submit = event => {
    event.preventDefault();
    setError(null);
    action.mutate(
      { email: email.trim(), password },
      {
        onError: e => {
          if (mode === "login" && e instanceof ApiError && (e.status === 401 || e.code === "invalid_credentials"))
            return setError("Неверная почта или пароль.");
          if (mode === "signup" && e instanceof ApiError && e.status === 409)
            return setError("Аккаунт с этой почтой уже есть. Войди по ссылке из письма или по паролю.");
          setError(errorText(e, mode === "signup" ? "Не получилось создать аккаунт. Попробуй ещё раз." : "Не получилось войти. Попробуй ещё раз."));
        },
      },
    );
  };
  return jsxs(Fragment, {
    children: [
      jsx(Heading, { title: copy.passwordTitle }),
      jsxs("form", {
        className: "mt-8 grid gap-4",
        onSubmit: submit,
        children: [
          jsx(Field, {
            label: "Почта",
            type: "email",
            name: "email",
            autoComplete: "username",
            inputMode: "email",
            placeholder: "you@agency.ru",
            required: true,
            autoFocus: !email,
            value: email,
            onChange: e => setEmail(e.target.value),
          }),
          jsx(Field, {
            label: "Пароль",
            type: "password",
            name: "password",
            autoComplete: copy.passwordAutocomplete,
            required: true,
            minLength: mode === "signup" ? 8 : void 0,
            autoFocus: !!email,
            hint: mode === "signup" ? "Минимум 8 символов." : void 0,
            value: password,
            onChange: e => setPassword(e.target.value),
            "aria-invalid": error ? true : void 0,
          }),
          jsx(FormError, { children: error }),
          jsx(Button, { type: "submit", className: "h-11 w-full text-[15px] sm:h-11", loading: action.isPending, children: copy.passwordSubmit }),
        ],
      }),
      jsx("div", {
        className: "mt-6 text-center",
        children: jsx("button", {
          type: "button",
          className: quietButtonClass,
          onClick: onUseLink,
          children: mode === "login" ? "Не помнишь пароль? Войти по ссылке из письма" : "Без пароля, по ссылке из письма",
        }),
      }),
    ],
  });
}

function SentStep({ email, next, onChangeEmail }) {
  const start = useEmailStart();
  const verify = useEmailCode();
  const [code, setCode] = useState("");
  const [error, setError] = useState(null);
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN_S);
  const [resent, setResent] = useState(false);
  useTitle("Проверь почту");

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown(c => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const resend = () => {
    setError(null);
    start.mutate(
      { email: email.trim(), next },
      {
        onSuccess: () => { setResent(true); setCooldown(RESEND_COOLDOWN_S); },
        onError: e => setError(errorText(e, "Не получилось отправить письмо ещё раз. Попробуй позже.")),
      },
    );
  };
  const submitCode = event => {
    event.preventDefault();
    setError(null);
    verify.mutate(
      { email: email.trim(), code: code.replace(/\s+/g, "") },
      { onError: e => setError(e instanceof ApiError && e.status < 500 && e.status !== 429 ? "Код не подошёл. Проверь его или запроси новое письмо." : errorText(e, "Не получилось войти. Попробуй ещё раз.")) },
    );
  };

  return jsxs(Fragment, {
    children: [
      jsxs(Heading, {
        title: "Проверь почту",
        children: [
          "Мы отправили ссылку для входа на ",
          jsx("span", { className: "font-medium text-foreground", children: email }),
          ". Открой письмо и нажми на ссылку — вход произойдёт сам.",
        ],
      }),
      jsxs("form", {
        className: "mt-8 grid gap-4",
        onSubmit: submitCode,
        children: [
          jsx(Field, {
            label: "Или введи код из письма",
            name: "code",
            autoComplete: "one-time-code",
            inputMode: "numeric",
            pattern: "[0-9 ]*",
            maxLength: 12,
            required: true,
            value: code,
            onChange: e => setCode(e.target.value),
            "aria-invalid": error ? true : void 0,
          }),
          jsx(FormError, { children: error }),
          jsx(Button, { type: "submit", variant: "outline", className: "h-11 w-full text-[15px] sm:h-11", loading: verify.isPending, children: "Войти по коду" }),
        ],
      }),
      jsxs("div", {
        className: "mt-6 flex flex-wrap items-center justify-center gap-x-4",
        children: [
          jsx("button", {
            type: "button",
            className: quietButtonClass,
            disabled: cooldown > 0 || start.isPending,
            onClick: resend,
            children: cooldown > 0 ? `Отправить ещё раз через ${cooldown} с` : "Отправить ещё раз",
          }),
          jsx("button", { type: "button", className: quietButtonClass, onClick: onChangeEmail, children: "Другая почта" }),
        ],
      }),
      jsx("p", {
        "aria-live": "polite",
        className: cn("mt-2 text-center text-sm text-muted-foreground", !resent && "sr-only"),
        children: resent ? "Письмо отправлено ещё раз." : "",
      }),
      jsx("p", {
        className: "mt-6 text-center text-sm text-pretty text-muted-foreground",
        children: "Письма нет? Проверь папку «Спам» и «Промоакции».",
      }),
    ],
  });
}

export function LoginPage() {
  return jsx(AuthPage, { mode: "login" });
}

export function SignupPage() {
  return jsx(AuthPage, { mode: "signup" });
}

// /login/link?token=…: подтверждаем вход кнопкой, а не автоматически —
// почтовые сканеры, открывающие ссылки, не израсходуют одноразовый токен.
export function LinkPage() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const next = safeNext(params.get("next"));
  const me = useMe();
  const inspect = useLinkInspect(token);
  const confirm = useLinkConfirm();
  const resend = useLinkResend();
  useTitle("Вход по ссылке");

  if (me.data && !confirm.isPending) return jsx(Navigate, { to: next, replace: true });

  let body;
  if (!token || inspect.isError) {
    body = jsxs(Fragment, {
      children: [
        jsx(Heading, {
          title: "Ссылка не работает",
          children: "Похоже, она устарела или уже использована. Запроси новую — письмо придёт за минуту.",
        }),
        jsx("div", {
          className: "mt-8 grid gap-3",
          children: token
            ? jsx(Button, {
                className: "h-11 w-full text-[15px] sm:h-11",
                loading: resend.isPending,
                disabled: resend.isSuccess,
                onClick: () => resend.mutate(token),
                children: resend.isSuccess ? "Новая ссылка отправлена — проверь почту" : "Прислать новую ссылку",
              })
            : jsx(Button, { asChild: true, className: "h-11 w-full text-[15px] sm:h-11", children: jsx(Link, { to: "/login", children: "Войти заново" }) }),
        }),
        resend.isError && jsx("div", { className: "mt-4", children: jsx(FormError, { children: errorText(resend.error, "Не получилось отправить. Попробуй войти заново.") }) }),
      ],
    });
  } else {
    const email = inspect.data?.email;
    body = jsxs(Fragment, {
      children: [
        jsx(Heading, {
          title: `Вход в ${brand.name}`,
          children: email
            ? jsxs(Fragment, { children: ["Ты входишь как ", jsx("span", { className: "font-medium text-foreground", children: email }), "."] })
            : "Проверяем ссылку…",
        }),
        jsxs("div", {
          className: "mt-8 grid gap-4",
          children: [
            jsx(Button, {
              className: "h-11 w-full text-[15px] sm:h-11",
              loading: confirm.isPending || inspect.isPending,
              onClick: () => confirm.mutate({ token }),
              children: "Войти",
            }),
            confirm.isError && jsx(FormError, { children: errorText(confirm.error, "Не получилось войти по ссылке. Запроси новую.") }),
          ],
        }),
      ],
    });
  }
  return jsx(AuthLayout, { children: body });
}
