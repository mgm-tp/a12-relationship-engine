// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module documentGraph/redux
 * @experimental
 */
import { changeCounter } from "../core/changeLog/changeLogImpl.js";

import * as DgActions from "./actions.js";
import { dhReducersFactory as dgReducerFactory } from "./dhReducers.js";
import * as DgReducers from "./dhReducersImpl.js";

/** @deprecated @legacy */
export { changeCounter };
/** @deprecated @legacy */
export { DgReducers };
/** @deprecated @legacy */
export { DgActions };
/** @deprecated @legacy */
export { dgReducerFactory };
