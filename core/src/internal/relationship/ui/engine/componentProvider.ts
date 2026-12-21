// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */
import { type Relationship } from "../../relationship.js";

import { type ListProps, type MultiSelectionProps, type SingleSelectionProps } from "../components/api.js";

export interface MultiSelectionComponent {
	readonly type: "MultiSelection";
	readonly component: React.ComponentType<MultiSelectionProps>;
	readonly componentProps?: {};
}
export interface SingleSelectionComponent {
	readonly type: "SingleSelection";
	readonly component: React.ComponentType<SingleSelectionProps>;
	readonly componentProps?: {};
}
export interface ListComponent {
	readonly type: "List";
	readonly component: React.ComponentType<ListProps>;
	readonly componentProps?: {};
}
export type Component = ListComponent | SingleSelectionComponent | MultiSelectionComponent;
export type ComponentProvider = (config: Relationship.ComponentConfiguration) => Component | undefined;
