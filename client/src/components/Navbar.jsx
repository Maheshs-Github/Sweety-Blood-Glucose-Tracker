import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import sweetyLogo from '../assets/sweety.webp';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <NavLink to="/" className="brand" aria-label="Sweety home">
          <img src={sweetyLogo} alt="Sweety" className="brand-logo" />
        </NavLink>

        <nav className="nav-links" aria-label="Main navigation">
          <NavLink
            to="/"
            end
            className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
          >
            Dashboard
          </NavLink>
          <NavLink
            to="/readings"
            className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
          >
            All Readings
          </NavLink>
          <NavLink
            to="/reports"
            className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
          >
            Reports
          </NavLink>
        </nav>

        <div className="nav-user">
          {user && <span className="user-name">{user.name}</span>}
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </div>
    </header>
  );
}

