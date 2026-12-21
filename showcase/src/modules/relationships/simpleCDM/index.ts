// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type * as React from "react";

import { type ApplicationModel, type View } from "@com.mgmtp.a12.client/client-core";

import { type SampleAppModule } from "../../../utils/SampleAppModule.js";

import { CustomRelationshipFormEngine } from "./CustomRelationshipFormEngine.js";
import appmodel from "./SimpleCDM.appmodel.json" with { type: "json" };

const SimpleCDMModule: SampleAppModule = {
	id: "relationships.scdm",
	model: () => appmodel as ApplicationModel
};

export function sortedRelationshipFormEngineProvider(componentName: string): React.ComponentType<View> | undefined {
	const components: { [name: string]: React.ComponentType<View> | undefined } = {
		SortedRelationshipFormEngine: CustomRelationshipFormEngine
	};

	return components[componentName];
}

export default SimpleCDMModule;
