import { Outlet } from "react-router-dom";

const AuthLayout = () => {
    return (
        <div className="min-h-screen w-full flex items-center justify-center p-4" style={{ background: 'linear-gradient(0deg, #101041 0%, #2E2E6B 100%)' }}>
            <div className="w-full max-w-[472px] bg-white rounded-2xl shadow-2xl p-8 md:p-10">
                <div className="flex justify-center">
                    <img src="/images/Guardian-Gaze-Logo.svg" alt="Guardian Gaze Logo" className="mb-4" />
                </div>

                <Outlet />
            </div>
        </div>
    );
}

export default AuthLayout;