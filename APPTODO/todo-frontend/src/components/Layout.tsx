import React, { useState, useEffect } from 'react';
import { Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import Select from 'react-select';
import './layout.css';


const Layout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  
  const isLoggedIn = localStorage.getItem('token');
  const userName = localStorage.getItem('userName') || 'U'; 

  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [status, setStatus] = useState(searchParams.get('status') || '');
  const [priority, setPriority] = useState(searchParams.get('priority') || '');
  
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
    if (isLoggedIn) {
      const newParams = new URLSearchParams();
      
      if (searchTerm) newParams.set('search', searchTerm);
      if (status) newParams.set('status', status);
      if (priority) newParams.set('priority', priority);
      
   
      const currentParamsString = searchParams.toString();
      const newParamsString = newParams.toString();
      
      if (currentParamsString !== newParamsString) {
        setSearchParams(newParams, { replace: true });
      }
      
     
      localStorage.setItem('todo-filters', JSON.stringify({ searchTerm, status, priority }));
    }
  }, [searchTerm, status, priority, isLoggedIn, searchParams, setSearchParams]);

  
  useEffect(() => {
    if (isLoggedIn) {
      const urlSearch = searchParams.get('search') || '';
      const urlStatus = searchParams.get('status') || '';
      const urlPriority = searchParams.get('priority') || '';
      
      if (urlSearch !== searchTerm) setSearchTerm(urlSearch);
      if (urlStatus !== status) setStatus(urlStatus);
      if (urlPriority !== priority) setPriority(urlPriority);
    }
  }, [searchParams, isLoggedIn]);

  
  useEffect(() => {
    if (!isLoggedIn) {
      setSearchTerm('');
      setStatus('');
      setPriority('');
      if (searchParams.toString()) {
        setSearchParams(new URLSearchParams(), { replace: true });
      }
    }
  }, [isLoggedIn, setSearchParams]);

  const handleLogout = () => { 
    localStorage.removeItem('token');
    localStorage.removeItem('userName');
    navigate('/');
    window.location.reload();
  };

  const pageName = () => {
    const path = location.pathname;
    if (path === '/') return 'Login';
    if (path === '/signup') return 'Signup';
    if (path.startsWith('/verify')) return 'Verify Email';
    if (path === '/email-sent') return 'Email Sent';
    if (path === '/todos' || path === '/dashboard') return 'Dashboard';
    return '';
  };

  const statusOptions = [
    { value: '', label: 'All' },
    { value: 'todo', label: 'Todo' },
    { value: 'in-progress', label: 'In Progress' },
    { value: 'completed', label: 'Completed' },
  ];

  const priorityOptions = [
    { value: '', label: 'All' },
    { value: 'low', label: 'Low' },
    { value: 'medium', label: 'Medium' },
    { value: 'high', label: 'High' },
  ];

 
  const handleSearchChange = (e) => {
    setSearchTerm(e.target.value);
  };

  const handleStatusChange = (option) => {
    setStatus(option?.value || '');
  };

  const handlePriorityChange = (option) => {
    setPriority(option?.value || '');
  };

  
  const clearFilters = () => {
    setSearchTerm('');
    setStatus('');
    setPriority('');
  };

  return (
    <>
      <nav className="navbar">
        <div className="navbar-left">
          <h2>Todo App</h2>
        </div>

        <div className="navbar-center">
          <h3>{pageName()}</h3>
        </div>

        <div className="navbar-right">
          {!isLoggedIn ? (
            <>
              <button onClick={() => navigate('/')}>Login</button>
              <button onClick={() => navigate('/signup')}>Signup</button>
            </>
          ) : (
            <>
              <input
                type="text"
                placeholder="Search Todos"
                className="search-bar"
                value={searchTerm}
                onChange={handleSearchChange}
              />

              <Select
                className="react-select"
                classNamePrefix="react-select"
                options={statusOptions}
                value={statusOptions.find((opt) => opt.value === status)}
                onChange={handleStatusChange}
                placeholder="Status"
                isClearable
              />

              <Select
                className="react-select"
                classNamePrefix="react-select"
                options={priorityOptions}
                value={priorityOptions.find((opt) => opt.value === priority)}
                onChange={handlePriorityChange}
                placeholder="Priority"
                isClearable
              />

              {(searchTerm || status || priority) && (
                <button 
                  onClick={clearFilters}
                  className="clear-filters-btn"
                  title="Clear all filters"
                >
                  Clear
                </button>
              )}

               <div className="profile-dropdown-container">
                <div
                  className="profile-initial"
                  onClick={() => setShowDropdown((prev) => !prev)}
                  title="Profile"
                >
                  {userName.charAt(0).toUpperCase()}
                </div>
                 {showDropdown && (
            <div className="dropdown-menu">
                    <button onClick={handleLogout} className="logout-btn">
                      Logout
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </nav>
      <main className="main-content">
        <Outlet />
      </main>
    </>
  );
};

export default Layout;