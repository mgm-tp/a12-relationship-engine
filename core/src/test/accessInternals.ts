// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// hack to make code accessible that was marked "internal"
//
// The @internal annotation only removes the types from the generated .d.ts files.
// Functions are still present in the compiled .js files, and can be used freely.
// But since the ts compiler can not find type definitions, there will be a compile error.
// To fix this, we declare the module here.
// To get (semi-)correct typings, we import the types from the packaged source (!) folders.

// import type * as C1 from "@com.mgmtp.a12.client/client-core/src/core/model/internal/expandDescriptors.js";

// declare module "@com.mgmtp.a12.client/client-core/lib/core/model/internal/expandDescriptors.js" {
// 	export const expandDescriptors: typeof C1.expandDescriptors;
// }
