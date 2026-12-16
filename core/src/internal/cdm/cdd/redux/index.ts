// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module cdm/cdd
 * @experimental
 */
import * as CddActions from "./actions.js";
import { cddActivityStateAdapter } from "./cddMiddlewareAdapterFactory.js";
import { dhReducers as cddReducers } from "./dhReducers.js";
import { dataHolderReducerExtension } from "./dhReducersImpl.js";
import { CddSelectors } from "./selectors.js";

/**
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export const cddDataHolderReducerExtension = dataHolderReducerExtension;

export { cddReducers, CddSelectors, CddActions, cddActivityStateAdapter };
