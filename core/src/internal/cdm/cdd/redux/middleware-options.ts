// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module cdm/cdd
 * @experimental
 */

import type { MiddlewareOptions, FormEngineSelectors } from "@com.mgmtp.a12.formengine/formengine-core";

/**
 * Configuration options for computing and validating
 * the new document.
 * Please refer to the form-engine documentation
 * for more information about these parameters.
 *
 * @deprecated Use the new architecture instead.
 * @legacy
 */
export interface CdmMiddlewareOptions extends Pick<MiddlewareOptions, "kernelOptionsProvider"> {
	readonly engineStateSelector?: FormEngineSelectors.EngineStateSelector;
}
