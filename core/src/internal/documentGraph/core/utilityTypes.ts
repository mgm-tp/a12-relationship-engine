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
 */
export type DocRef = string;
export type LinkId = string;
export type ElementRef = DocRef | LinkId;

export type RelshPath = string;

export type DeepReadonly<T> = { readonly [P in keyof T]: DeepReadonly<T[P]> };
