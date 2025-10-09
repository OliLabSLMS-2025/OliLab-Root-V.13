import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { IconOliveBranch, IconLoader } from '../components/icons';

export const LoginPage: React.FC = () => {
    const [loginIdentifier, setLoginIdentifier] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    useEffect(() => {
        const state = location.state as { message?: string } | null;
        if(state?.message) {
            setSuccessMessage(state.message);
            window.history.replaceState({}, document.title)
        }
    }, [location]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setSuccessMessage('');
        setIsLoading(true);

        await new Promise(res => setTimeout(res, 500));
        
        try {
            login(loginIdentifier, password);
            navigate('/dashboard', { replace: true });
        } catch (err: any) {
            setError(err.message || 'An unknown error occurred.');
            setPassword('');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex items-center justify-center min-h-screen bg-slate-900">
            <div className="w-full max-w-sm p-8 space-y-8 bg-slate-800 rounded-2xl shadow-2xl border border-slate-700">
                <div className="flex flex-col items-center">
                    <div className="p-3 bg-emerald-600 rounded-lg mb-4">
                        <IconOliveBranch />
                    </div>
                    <h1 className="text-3xl font-bold text-white">OliLab</h1>
                    <p className="text-slate-400">Science Laboratory Management System</p>
                </div>

                {successMessage && (
                    <div className="p-3 bg-green-900/50 border border-green-700 text-green-300 text-sm rounded-lg text-center">
                        {successMessage}
                    </div>
                )}
                
                <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
                    <div className="rounded-md shadow-sm space-y-4">
                        <div>
                             <label htmlFor="loginIdentifier" className="sr-only">Username, Email, or LRN</label>
                            <input
                                id="loginIdentifier"
                                name="loginIdentifier"
                                type="text"
                                autoComplete="username"
                                required
                                value={loginIdentifier}
                                onChange={(e) => setLoginIdentifier(e.target.value)}
                                className="appearance-none rounded-lg relative block w-full px-3 py-3 border border-slate-600 bg-slate-700 text-white placeholder-slate-400 focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 focus:z-10 sm:text-sm"
                                placeholder="Username, Email, or LRN"
                            />
                        </div>
                        <div>
                             <label htmlFor="password" className="sr-only">Password</label>
                            <input
                                id="password"
                                name="password"
                                type="password"
                                autoComplete="current-password"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="appearance-none rounded-lg relative block w-full px-3 py-3 border border-slate-600 bg-slate-700 text-white placeholder-slate-400 focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 focus:z-10 sm:text-sm"
                                placeholder="Password"
                            />
                        </div>
                    </div>
                    
                    {error && (
                        <p className="text-center text-sm text-red-400 animate-in fade-in-0">{error}</p>
                    )}

                    <div>
                        <button
                            type="submit"
                            disabled={isLoading || !password || !loginIdentifier}
                            className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-lg text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-800 focus:ring-emerald-500 disabled:bg-slate-600 disabled:cursor-not-allowed transition-colors"
                        >
                            {isLoading ? (
                                <IconLoader className="h-5 w-5" />
                            ) : (
                                'Sign In'
                            )}
                        </button>
                    </div>
                </form>
                <p className="text-center text-sm text-slate-400">
                    Don't have an account?{' '}
                    <Link to="/signup" className="font-medium text-emerald-400 hover:text-emerald-300">
                        Sign Up
                    </Link>
                </p>
            </div>
        </div>
    );
};
