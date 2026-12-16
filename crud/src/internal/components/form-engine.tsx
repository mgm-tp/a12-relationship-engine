// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * This is a customized Form Engine view with support for Relationships.
 */

import React, { useContext } from "react";

import { type View, ViewViews } from "@com.mgmtp.a12.client/client-core";
import {
	type FormModel,
	FormEngineViews,
	type FormModelMap,
	DefaultFormModelMap
} from "@com.mgmtp.a12.formengine/formengine-core";
import { RelationshipEngineFactories } from "@com.mgmtp.a12.relationshipengine/relationshipengine-core";

import { ErrorPanel } from "./error-panel.js";

type ScreenComponent = FormModelMap.FormModelMapEntry<FormModel.Screen>["component"];

const RelationshipFormModelMap = RelationshipEngineFactories.createFormModelMap();

const DefaultFormModelMapWithRelationshipEngine: FormModelMap = {
	...DefaultFormModelMap,
	...RelationshipFormModelMap
};

const DefaultScreenWithErrorPanel = createScreenWithErrorPanel(RelationshipFormModelMap.Screen.component);

export namespace CRUDFormEngineView {
	export type Props = View & FormEngineViews.FormEngineProps;
}

/** @internal */
export function CRUDFormEngineView(props: CRUDFormEngineView.Props): React.ReactNode {
	const enablements = RelationshipEngineFactories.useFormEngineEnablements(props.activityId, props.enablements);
	const screenOverride = props.formModelMap?.Screen.component;
	const ScreenWithErrorPanel = React.useMemo(
		() => (screenOverride ? createScreenWithErrorPanel(screenOverride) : DefaultScreenWithErrorPanel),
		[screenOverride]
	);
	const formModelMap = React.useMemo<FormModelMap>(
		() => ({
			...DefaultFormModelMapWithRelationshipEngine,
			...props.formModelMap,
			Screen: { component: ScreenWithErrorPanel }
		}),
		[props.formModelMap, ScreenWithErrorPanel]
	);

	return <FormEngineViews.FormEngine {...props} formModelMap={formModelMap} enablements={enablements} />;
}

function createScreenWithErrorPanel(InnerScreen: ScreenComponent): ScreenComponent {
	return function ScreenWithErrorPanel(props: FormModelMap.FormModelComponentProps<FormModel.Screen>) {
		const { activityId } = useContext(ViewViews.ActivityContext) ?? {};

		return (
			<>
				{activityId && <ErrorPanel activityId={activityId} />}
				<InnerScreen {...props} />
			</>
		);
	};
}
