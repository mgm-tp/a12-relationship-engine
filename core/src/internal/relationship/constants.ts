// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 */

/** @internal */
export const DROP_DOWN_SELECTION = "DropDownSelection";

/** @internal */
export const DUAL_PANE_SELECTION = "DualPaneSelection";

/** @internal */
export const TABLE_LIST = "TableList";

/** @internal */
export const COMPONENT_NAMES = [DROP_DOWN_SELECTION, DUAL_PANE_SELECTION, TABLE_LIST] as const;

/** @internal */
export type ComponentName = (typeof COMPONENT_NAMES)[number];

/** @internal */
export namespace ComponentName {
	export function isInstance(value: unknown): value is ComponentName {
		return COMPONENT_NAMES.includes(value as ComponentName);
	}
}

/** @internal */
export const DEFAULT_PAGE_SIZE = 10;
