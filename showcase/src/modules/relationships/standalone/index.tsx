// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import * as React from "react";

import { type ApplicationModel, type View } from "@com.mgmtp.a12.client/client-core";
import { CRUDViews } from "@com.mgmtp.a12.crud/crud-core";

import { type SampleAppModule } from "../../../utils/SampleAppModule.js";

import RelationshipUiOnly from "./RelationshipUiOnly.js";
import appModel from "./standalone.appmodel.json" with { type: "json" };

const StandaloneModule: SampleAppModule = {
	id: "relationships.standalone",
	model: () => appModel as ApplicationModel
};

export function createRelationshipStandaloneViewProvider(): (
	componentName: string
) => React.ComponentType<View> | undefined {
	const components: { [name: string]: React.ComponentType<View> } = {
		RelationshipFormEngine: (props) => <CRUDViews.FormEngineView {...props} />,
		RelationshipUiOnly
	};

	return function provider(name) {
		return components[name];
	};
}

export default StandaloneModule;
