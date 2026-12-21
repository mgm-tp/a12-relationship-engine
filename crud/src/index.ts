// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

export { RESOURCE_KEYS as CRUD_RESOURCE_KEYS } from "./internal/languages/index.js";
export { CRUDFactories } from "./internal/factories.js";
export { CRUDViews } from "./internal/views.js";
export { EventNames } from "./internal/events.js";

// Composable application factory exports
export { withCRUD, withCRUDMiddleware, withCRUDSagas, type ApplicationWithCRUDConfig } from "./applicationFactory.js";
