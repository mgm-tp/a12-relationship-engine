// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { MiddlewareOptions } from "@com.mgmtp.a12.formengine/formengine-core";

/**
 * Options for {@link RelationshipEngineFactories.createMiddlewares} and {@link RelationshipEngineFactories.createSagas}.
 * @experimental
 */
export type RelationshipEngineMiddlewareOptions = Pick<MiddlewareOptions, "kernelOptionsProvider">;
