import { Fragment } from "react";
import { Helmet } from "react-helmet-async";
import LoadingState from "../common/LoadingState";

const MainContent = ({ title, description, isLoading = false, children }) => {
    return (
        <Fragment>
            <Helmet>
                <title>{title ?? window.document.title}</title>
                <meta name="description" content={description} />
            </Helmet>

            {isLoading ? <LoadingState /> : <Fragment>
                <div className="mb-[1.5rem]">
                    <h1 className="page-title text-2xl font-bold text-guardian-navy lg:mt-[-10px]">{title}</h1>
                    <p className="text-[12px] text-gray-500 mt-[2px] m-0">{description}</p>
                </div>

                {children}
            </Fragment>}
        </Fragment>
    );
}

export default MainContent;