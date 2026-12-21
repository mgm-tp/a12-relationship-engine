// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// tag::content[]
import React from "react";

import { FrameFactories, type View } from "@com.mgmtp.a12.client/client-core";
import { CRUDViews } from "@com.mgmtp.a12.crud/crud-core";

export function viewProvider(componentName: string): React.ComponentType<View> {
	return FrameFactories.viewProvider(componentName) || crudViewProvider(componentName) || Placeholder;
}

const crudViewProvider = createCRUDViewProvider();

function createCRUDViewProvider(): (componentName: string) => React.ComponentType<View> | undefined {
	const components: { [name: string]: React.ComponentType<View> | undefined } = {
		FormCRUD: CRUDViews.FormEngineView,
		OverviewCRUD: CRUDViews.OverviewEngineView
	};

	return function provider(name) {
		return components[name];
	};
}

function Placeholder(): React.ReactNode {
	return <div>ERROR: NO COMPONENT FOUND</div>;
}
// end::content[]
