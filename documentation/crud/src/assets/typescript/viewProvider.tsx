// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// tag::main[]

import React from "react";

import { type View, FrameFactories } from "@com.mgmtp.a12.client/client-core";
import { CRUDViews, CRUDFactories } from "@com.mgmtp.a12.crud/crud-core";

export function viewProvider(componentName: string): React.ComponentType<View> {
	return (
		FrameFactories.viewProvider(componentName) ||
		// CRUD overview view, view name "OverviewCRUD"
		CRUDFactories.createCRUDRenderer(componentName) ||
		// CRUD form view, view name "FormCRUD"
		crudFormViewProvider(componentName) ||
		Placeholder
	);
}

function crudFormViewProvider(componentName: string): React.ComponentType<View> | undefined {
	return componentName === "FormCRUD" ? CRUDViews.FormEngineView : undefined;
}

function Placeholder(): React.ReactNode {
	return <div>ERROR: NO CONTAINER FOUND</div>;
}

// end::main[]
