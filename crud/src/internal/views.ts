// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type React from "react";

import { CRUDFormEngineView } from "./components/form-engine.js";
import { LegacyRelationshipFormEngineView } from "./components/legacy-relationship-form-engine.js";
import { CRUDOverviewView } from "./components/overview-engine.js";

/**
 * Drop-in CRUD views, fine in production but not meant to be customized.
 * For custom behavior use `OverviewEngineFactories.ViewComponent` / `FormEngineViews.FormEngine`.
 */
export namespace CRUDViews {
	/**
	 * CRUD form view for the legacy Relationship Engine; `withCRUD` registers it as `"FormCRUD"`.
	 * Does not accept `formModelMap`/`widgetMap` props.
	 */
	export const FormEngineView: React.FC<LegacyRelationshipFormEngineView.Props> = LegacyRelationshipFormEngineView;

	/**
	 * CRUD form view for `withRelationshipEngine`, registered by `withCRUD` as `"FormCRUD"`.
	 * @experimental but expected to replace `FormEngineView` in the near future.
	 */
	export const FormEngineWithRelationshipEngineView: React.FC<CRUDFormEngineView.Props> = CRUDFormEngineView;

	/** CRUD overview view, registered as `"OverviewCRUD"`; handles add, delete and opening a row. */
	export const OverviewEngineView: React.FC<CRUDOverviewView.Props> = CRUDOverviewView;
}

export { LegacyRelationshipFormEngineView, CRUDFormEngineView, CRUDOverviewView };
