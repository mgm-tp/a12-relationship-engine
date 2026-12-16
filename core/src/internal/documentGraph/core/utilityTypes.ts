// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module documentGraph/core
 * @experimental
 */

/**
 * Prefer to use these string aliases for self-documentation of the usage
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export type DocRef = string;

/**
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export type LinkId = string;

/**
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export type ElementRef = DocRef | LinkId;

/**
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export type RelshPath = string;

/**
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export type DeepReadonly<T> = { readonly [P in keyof T]: DeepReadonly<T[P]> };
