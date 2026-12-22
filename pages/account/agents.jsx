import React from 'react';
import BreadCrumb from '~/shared/ui/breadcrumb';
import PageContainer from '~/widgets/layouts/PageContainer';
import Meta from '~/shared/ui/meta';
import SidebarLayout from '~/widgets/sidebar/SidebarLayout';
import { AgentPurchases } from '~/features/soffx-agent-plans';

const AccountAgents = () => {
    const breadCrumb = [
        { text: 'Bosh sahifa', url: '/' },
        { text: 'Agent xaridlari' },
    ];
    return (
        <PageContainer>
            <div className="ps-page--my-account">
                <BreadCrumb breacrumb={breadCrumb} />
                <Meta
                    title={'Agent xaridlari'}
                    description={'Sotib olgan Soffx agentlaringiz: tarif, muddat va to‘lovlar.'}
                />
                <div className="ps-whishlist">
                    <div className="container mb-5">
                        <h1 className="page-title mt-5">Agent xaridlari</h1>
                        <SidebarLayout>
                            <AgentPurchases />
                        </SidebarLayout>
                    </div>
                </div>
            </div>
        </PageContainer>
    );
};

export default AccountAgents;
