// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { JSX, ComponentType } from "react";

import { type View, FrameFactories, type ViewNGProps } from "@com.mgmtp.a12.client/client-core";
import { CRUDViews } from "@com.mgmtp.a12.crud/crud-core";
import { FormEngineViews } from "@com.mgmtp.a12.formengine/formengine-core";

import { CustomRelationshipFormEngine } from "./modules/relationships/simpleCDM/CustomRelationshipFormEngine.js";

const ProgressComponent = FrameFactories.createProgressComponentProvider()([], "");

/**
 * Wraps a {@link View}-based component with a progress indicator and exposes it as a viewNG
 * component, so it can be referenced directly from a `DynamicConfiguration` flow.
 *
 * NG layouts do not automatically wrap views with a `ProgressComponent`, hence the explicit
 * wrapper here.
 */
function withProgressIndicator(Component: ComponentType<View>): ComponentType<ViewNGProps> {
	const componentName = Component.displayName ?? Component.name;

	function WithProgressIndicator(props: ViewNGProps): JSX.Element {
		return (
			<ProgressComponent activityId={props.activityId}>
				<Component {...props} name={componentName} />
			</ProgressComponent>
		);
	}

	WithProgressIndicator.displayName = `withProgressIndicator(${componentName})`;

	return WithProgressIndicator;
}

/**
 * Which Relationship Engine architecture the `RelationshipFormEngine` view renders with.
 *
 * - `new`: composable `FormEngineWithRelationshipEngineView` (paired with
 *   `RelationshipEngineFactories.createDataProviders()`).
 * - `legacy`: `FormEngineView` / `LegacyRelationshipFormEngineView` (paired with the old
 *   `createCddDataProvider` / `RelationshipFactories.createRelationshipDataProvider`).
 *
 * The view and the data providers must come from the same architecture, otherwise bindings
 * (dropdown, dual pane, table list) cannot resolve their candidate data.
 */
export type RelationshipEngineArch = "new" | "legacy";

function relationshipFormEngineView(arch: RelationshipEngineArch): ComponentType<View> {
	return arch === "legacy"
		? (props) => <CRUDViews.FormEngineView {...props} />
		: (props) => <CRUDViews.FormEngineWithRelationshipEngineView {...props} />;
}

/**
 * The table renderer of the Overview Engine and Form Engine views the modules mount. They are mounted directly,
 * so the engines' `viewConfig` does not reach them. The legacy app keeps the `Table`.
 */
function tableRendererProps(arch: RelationshipEngineArch): { readonly enableDataTable?: boolean } {
	return arch === "new" ? { enableDataTable: true } : {};
}

function createViewComponents(arch: RelationshipEngineArch) {
	const tableRenderer = tableRendererProps(arch);
	const RelationshipFormEngine = relationshipFormEngineView(arch);

	return {
		ShowcaseOverview: (props) => <CRUDViews.OverviewEngineView {...props} {...tableRenderer} />,
		OverviewCRUD: (props) => <CRUDViews.OverviewEngineView {...props} {...tableRenderer} />,
		RelationshipFormEngine: (props) => <RelationshipFormEngine {...props} {...tableRenderer} />,
		FormEngine: (props) => <FormEngineViews.FormEngine {...props} {...tableRenderer} />,
		SortedRelationshipFormEngine: (props) => <CustomRelationshipFormEngine {...props} {...tableRenderer} />
	} satisfies { [name: string]: ComponentType<View> };
}

export type ViewNGComponents = Record<keyof ReturnType<typeof createViewComponents>, ComponentType<ViewNGProps>>;

export function createViewNGComponents(arch: RelationshipEngineArch): ViewNGComponents {
	const viewComponents = createViewComponents(arch);

	return Object.fromEntries(
		Object.entries(viewComponents).map(([name, Component]) => [name, withProgressIndicator(Component)])
	) as ViewNGComponents;
}
