import { Fragment } from 'react';
import { Helmet } from 'react-helmet-async';
import { useSelector } from 'react-redux';
import CloudSecurityModule from '../../../components/cloud/CloudSecurityModule';

function CloudSecurity() {
    const { company } = useSelector((state) => state.company);
    const companyId   = company?.id ?? null;

    return (
        <Fragment>
            <Helmet>
                <title>Cloud Security</title>
            </Helmet>
            <div className="p-6">
                <CloudSecurityModule companyId={companyId} />
            </div>
        </Fragment>
    );
}

export default CloudSecurity;
