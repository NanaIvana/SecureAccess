// Coquille de l'application : barre latérale selon l'espace (client ou console) et le rôle.
import {
  Activity, Bell, BellRing, FileText, Gauge, History, Lock, LogOut, Menu, ScrollText, ShieldCheck,
  Settings, SlidersHorizontal, UserRound, Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
import { ROLES } from "../lib/labels";

function Logo() {
  return <img src="/logo.svg" alt="" width="38" height="38" />;
}

/** Initiales affichées dans l'avatar du profil. */
function initials(user) {
  const src = (user?.full_name || user?.email || "?").trim();
  const parts = src.split(/[\s@._-]+/).filter(Boolean);
  return ((parts[0]?.[0] || "") + (parts[1]?.[0] || "")).toUpperCase() || "?";
}

function Item({ to, icon: Icon, color, children, end, count }) {
  return (
    <NavLink to={to} end={end}>
      <span className={`ico ${color}`}><Icon size={16} /></span>
      <span>{children}</span>
      {count > 0 && <span className="count">{count > 999 ? "999+" : count}</span>}
    </NavLink>
  );
}

export default function Layout({ space }) {
  const { user, logout, isAdmin } = useAuth();
  const [open, setOpen] = useState(false);
  const [openAlerts, setOpenAlerts] = useState(0);
  const [unread, setUnread] = useState(0);
  const location = useLocation();
  const console_ = space === "console";

  useEffect(() => setOpen(false), [location.pathname]);

  // Compteur des alertes ouvertes (administrateur), rafraîchi toutes les 30 secondes
  useEffect(() => {
    if (!isAdmin) return undefined;
    let stop = false;
    const tick = () => api.get("/alerts/counts/", { params: { open: true } })
      .then(({ data }) => !stop && setOpenAlerts(Number(data.open ?? ((data.by_status.NOUVELLE || 0) + (data.by_status.EN_COURS || 0)))))
      .catch(() => {});
    tick();
    const id = setInterval(tick, 30000);
    return () => { stop = true; clearInterval(id); };
  }, [isAdmin]);

  // Notifications personnelles (toutes les minutes, et après chaque réponse)
  useEffect(() => {
    let stop = false;
    const tick = () => api.get("/notifications/unread/").then(({ data }) => !stop && setUnread(data.unread)).catch(() => {});
    tick();
    const id = setInterval(tick, 60000);
    window.addEventListener("sa:notifications", tick);
    return () => { stop = true; clearInterval(id); window.removeEventListener("sa:notifications", tick); };
  }, []);

  const base = console_ ? "/console" : "/espace";

  return (
    <div className={`shell ${space}`}>
      <aside className={`side${open ? " open" : ""}`} aria-label="Navigation principale">
        <div className="brand">
          <Logo />
          <div><strong>Secure<em>Access</em></strong><small>Protection des connexions</small></div>
        </div>
        <div className="space-tag">
          {console_ ? (isAdmin ? "Console d'administration" : "Console (lecture seule)") : "Mon espace sécurité"}
        </div>
        <nav className="nav">
          {console_ ? (
            <>
              <Item to="/console" end icon={Gauge} color="c-indigo">Tableau de bord</Item>
              {isAdmin && (
                <>
                  <Item to="/console/alertes" icon={BellRing} color="c-red" count={openAlerts}>Alertes</Item>
                  <Item to="/console/connexions" icon={Activity} color="c-sky">Connexions</Item>
                  <Item to="/console/utilisateurs" icon={Users} color="c-violet">Comptes</Item>
                </>
              )}
              <Item to="/console/rapport" icon={FileText} color="c-teal">Rapport de synthèse</Item>
              {isAdmin && (
                <>
                  <div className="nav-group">Détection</div>
                  <Item to="/console/detection" icon={SlidersHorizontal} color="c-amber">Règles et modèle</Item>
                </>
              )}
              <div className="nav-group">Conformité</div>
              <Item to="/console/protection" icon={Lock} color="c-green">Mesures de protection</Item>
              {isAdmin && <Item to="/console/audit" icon={ScrollText} color="c-slate">Journal d'audit</Item>}
            </>
          ) : (
            <>
              <Item to="/espace" end icon={ShieldCheck} color="c-teal">Ma sécurité</Item>
            </>
          )}
          <div className="nav-group">Mon compte</div>
          <Item to={`${base}/connexions-perso`} icon={History} color="c-sky">Mes connexions</Item>
          <Item to={`${base}/notifications`} icon={Bell} color="c-amber" count={unread}>Notifications</Item>
          <Item to={`${base}/compte`} icon={UserRound} color="c-violet">Mon compte</Item>
        </nav>
        <div className="side-foot">
          <div className="profile-card">
            <NavLink to={`${base}/compte`} className="avatar" aria-label="Mon profil">{initials(user)}</NavLink>
            <NavLink to={`${base}/compte`} className="meta" title={user?.email}>
              <div className="who">{user?.full_name || user?.email}</div>
              <div className="role">{ROLES[user?.role]}{user?.profile_type_label ? `, ${user.profile_type_label.toLowerCase()}` : ""}</div>
            </NavLink>
            <button className="icon-btn" onClick={() => logout()} aria-label="Se déconnecter" title="Se déconnecter"><LogOut size={18} /></button>
          </div>
          <div className="side-links">
            <NavLink to={`${base}/compte`}><Settings size={14} /> Paramètres</NavLink>
            <button className="logout" onClick={() => logout()}><LogOut size={14} /> Déconnexion</button>
          </div>
        </div>
      </aside>
      <div className="main">
        <div className="topbar">
          <button className="btn sm" onClick={() => setOpen(!open)} aria-label="Ouvrir le menu"><Menu size={16} /></button>
          <Logo /><strong>SecureAccess</strong>
        </div>
        <main className="content"><Outlet /></main>
      </div>
    </div>
  );
}
