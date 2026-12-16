// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/** Recursively makes every property of `T` optional, for deeply-overridable test fixtures. */
// No top-level import/export here: that omission keeps this a global script, so `DeepPartial<T>` needs no import.
type DeepPartial<T> = T extends (infer E)[]
	? DeepPartial<E>[]
	: T extends readonly (infer E)[]
		? readonly DeepPartial<E>[]
		: T extends object
			? { [K in keyof T]?: DeepPartial<T[K]> }
			: T;
