import React, { useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { authErrorMessage } from "../modules/auth/authService.js";
import Dialog from "./Dialog.jsx";
function AuthDialog({ initialMode = "login", onClose }) {
  const { service, refresh, user, loading } = useAuth();
  const [mode, setMode] = useState(initialMode), [busy, setBusy] = useState(false), [message, setMessage] = useState(""), [error, setError] = useState(false);
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget, values = Object.fromEntries(new FormData(form));
    setBusy(true);
    setMessage("");
    setError(false);
    try {
      if(mode==='recovery'){
        await service.requestPasswordReset(values.email);
        setMessage('Si existe una cuenta con ese correo, recibirás un enlace para restablecer la contraseña. Revisa también spam.');
        return;
      }
      if(mode==='reset'){
        if(!user)throw new Error('RECOVERY_SESSION_REQUIRED');
        await service.updatePassword(values.password);
        form.elements.password.value='';
        setMessage('Contraseña actualizada. Ya puedes continuar con tu cuenta.');
        return;
      }
      const data = mode === "register" ? await service.signUp(values) : await service.signIn(values);
      form.elements.password.value = "";
      if (data.session) {
        await refresh(data.session);
        onClose();
      } else {
        setMode("login");
        setMessage("Si el registro procede, recibir\xE1s un enlace de confirmaci\xF3n. Revisa tu correo y luego inicia sesi\xF3n.");
      }
    } catch (failure) {
      setError(true);
      setMessage(authErrorMessage(failure));
    } finally {
      setBusy(false);
    }
  }
  return <Dialog title={mode === 'reset' ? 'Nueva contraseña' : mode === 'recovery' ? 'Recuperar acceso' : mode === "register" ? "Crea tu cuenta" : "Iniciar sesi\xF3n"} onClose={onClose} className="auth-modal">
    <p className="market-help">Una cuenta para publicar requerimientos y ofertar.</p>
    {mode!=='reset'&&<div className="auth-tabs" role="group" aria-label="Tipo de acceso">{[["login", "Iniciar sesi\xF3n"], ["register", "Registrarse"]].map(([key, label]) => <button key={key} disabled={busy} aria-pressed={mode === key} onClick={() => {
    setMode(key);
    setMessage("");
  }}>{label}</button>)}</div>}
    <form className="market-form" onSubmit={submit} aria-busy={busy}><fieldset disabled={busy}>
      {mode === "register" && <label>Nombre completo<input name="name" autoComplete="name" maxLength={100} required /></label>}
      {mode!=='reset'&&<label>Correo electrónico<input name="email" type="email" autoComplete="email" required /></label>}
      {mode!=='recovery'&&<label>Contraseña<input key={mode} name="password" type="password" autoComplete={mode === "register"||mode==='reset' ? "new-password" : "current-password"} minLength={mode === "register"||mode==='reset' ? 8 : 1} required /></label>}
      {mode === "register" && <small>Mínimo 8 caracteres. Es posible que debas confirmar tu correo.</small>}
      <button className="button button-dark" type="submit" disabled={mode==='reset'&&(loading||!user)}>{busy ? "Procesando\u2026" : mode==='recovery'?'Enviar enlace':mode==='reset'?'Guardar contraseña':mode === "register" ? "Registrarme" : "Iniciar sesi\xF3n"}</button>
    </fieldset></form>{mode==='login'&&<button type="button" className="text-link" onClick={()=>{setMode('recovery');setMessage('');}}>Olvidé mi contraseña</button>}{mode==='recovery'&&<button type="button" className="text-link" onClick={()=>{setMode('login');setMessage('');}}>Volver a iniciar sesión</button>}{mode==='reset'&&!user&&<p role="status">{loading?'Comprobando enlace de recuperación…':'Abre el enlace recibido por correo para cambiar tu contraseña.'}</p>}{message && <p className="market-status" data-error={error} role="status">{message}</p>}
  </Dialog>;
}
export {
  AuthDialog as default
};
