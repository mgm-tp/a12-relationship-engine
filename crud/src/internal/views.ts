// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { type FormEngineViews } from "@com.mgmtp.a12.formengine/formengine-core";
import { type OverviewEngineFactories } from "@com.mgmtp.a12.overviewengine/overviewengine-core";

import { CRUDOverviewView } from "./components/overview-engine.js";
import { RelationshipFormEngineView } from "./components/relationship-form-engine.js";

/**
 * The CRUD View Components
 *
 * Please note that this extension is useful for analysts / modelers during development phase.
 * It is totally OK to use it in production **as long as it is used as a drop-in component without any customization.**
 */
export namespace CRUDViews {
	/**
	 * The form engine component within the CRUD view.
	 * This view also contains the relationship engine
	 *
	 * Note that this component should only be used as a drop-in component without any customization.
	 * For this reason, it is not possible to pass `formModelMap`/`widgetMap` as props.
	 */
	export const FormEngineView: React.ComponentType<
		Omit<FormEngineViews.FormEngineProps, "widgetMap" | "formModelMap">
	> = RelationshipFormEngineView;

	/** The overview engine component within the CRUD view */
	export const OverviewEngineView: React.ComponentType<OverviewEngineFactories.ViewComponentProps> & {
		handleProgressIndicator?: boolean;
	} = CRUDOverviewView;
}
