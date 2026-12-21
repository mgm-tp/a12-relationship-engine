// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module relationship
 * @experimental
 */
/** @internal */
export type Factory = (adapters: Adapters) => React.ComponentType;

/** @internal */
export interface Adapters {
	[type: string]: React.ComponentType<any> | undefined;
}
