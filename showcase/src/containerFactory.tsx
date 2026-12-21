// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import React from "react";

import { FrameFactories, type View } from "@com.mgmtp.a12.client/client-core";
import { CRUDFactories } from "@com.mgmtp.a12.crud/crud-core";
import { FormEngineViews } from "@com.mgmtp.a12.formengine/formengine-core";

import { sortedRelationshipFormEngineProvider } from "./modules/relationships/simpleCDM/index.js";
import { createRelationshipStandaloneViewProvider } from "./modules/relationships/standalone/index.js";
import { ShowcaseOverviewView } from "./views/showcaseOverview/ShowcaseOverviewView.js";

export function createViewProvider() {
	const formEngineViewProvider = createFormEngineViewProvider();
	const overviewEngineViewProvider = createOverviewEngineViewProvider();
	const relationshipStandaloneViewProvider = createRelationshipStandaloneViewProvider();

	return function viewProvider(componentName: string): React.ComponentType<View> {
		return (
			sortedRelationshipFormEngineProvider(componentName) ||
			relationshipStandaloneViewProvider(componentName) ||
			formEngineViewProvider(componentName) ||
			overviewEngineViewProvider(componentName) ||
			CRUDFactories.createCRUDRenderer(componentName) ||
			FrameFactories.viewProvider(componentName) ||
			Placeholder
		);
	};
}

function Placeholder(): React.ReactNode {
	return <div>ERROR: NO CONTAINER FOUND</div>;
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

function createOverviewEngineViewProvider(): (componentName: string) => React.ComponentType<View> | undefined {
	const components: { [name: string]: React.ComponentType<View> | undefined } = {
		ShowcaseOverview(props) {
			return <ShowcaseOverviewView {...props} />;
		}
	};
	return function overviewEngineProvider(name) {
		return components[name];
	};
}
