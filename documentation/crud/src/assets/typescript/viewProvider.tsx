// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// tag::main[]

import React from "react";

import { FrameFactories, type View } from "@com.mgmtp.a12.client/client-core";
import { CRUDFactories } from "@com.mgmtp.a12.crud/crud-core";
import { FormEngineViews } from "@com.mgmtp.a12.formengine/formengine-core";

export function createViewProvider() {
	const formEngineViewProvider = createFormEngineViewProvider();

	return function viewProvider(componentName: string): React.ComponentType<View> {
		return (
			FrameFactories.viewProvider(componentName) ||
			// Provides view component named "OverviewCRUD"
			CRUDFactories.createCRUDRenderer(componentName) ||
			// Provides view component named "FormEngine"
			formEngineViewProvider(componentName) ||
			Placeholder
		);
	};
}

function createFormEngineViewProvider(): (componentName: string) => React.ComponentType<View> | undefined {
	const components: { [name: string]: React.ComponentType<View> | undefined } = {
		FormEngine(props) {
			return <FormEngineViews.FormEngine {...props} />;
		}
	};

	return function formEngineProvider(name) {
		return components[name];
	};
}

function Placeholder(): React.ReactNode {
	return <div>ERROR: NO CONTAINER FOUND</div>;
}

// end::main[]
