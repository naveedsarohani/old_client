import { Fragment } from "react";
import { Helmet } from "react-helmet-async";
import { useSelector } from "react-redux";

const AuthContent = ({ title, description, children }) => {
    const { error, loading } = useSelector((state) => state.auth);

    return (
        <Fragment>
            <Helmet>
                <title>{title}</title>
                <meta name="description" content={description} />
            </Helmet>

            <h1 className="font-bold text-center" style={{ color: '#030440', fontSize: '28px', lineHeight: '1.15' }}>{title}</h1>
            <p className="text-center text-sm mb-8" style={{ color: '#6060A6' }}>{description}</p>

            {error && <div className="bg-red-50 border border-red-200 text-red-600 text-sm text-center p-3 rounded-lg mb-4">
                {error}
            </div>}

            {children}
        </Fragment>
    );
}

export default AuthContent;