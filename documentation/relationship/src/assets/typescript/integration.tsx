// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// tag::content[]

import React from "react";

import { FormEngineViews, DefaultFormModelMap } from "@com.mgmtp.a12.formengine/formengine-core";
import { RelationshipFormModelMap } from "@com.mgmtp.a12.relationshipengine/relationshipengine-core";

type RelationshipFormEngineViewProps = Omit<FormEngineViews.FormEngineProps, "widgetMap" | "formModelMap">;

export function RelationshipFormEngineView(props: RelationshipFormEngineViewProps): React.ReactNode {
	return (
		<FormEngineViews.FormEngine
			{...props}
			formModelMap={{
				...DefaultFormModelMap,
				...RelationshipFormModelMap
				// add your own customization here
			}}
		/>
	);
}
// end::content[]
