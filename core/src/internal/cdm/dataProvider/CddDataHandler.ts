// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

/**
 * @packageDocumentation
 * @module cdm/data-provider
 * @experimental
 */

import { type SagaGenerator } from "typed-redux-saga";

import { type DataProvider } from "@com.mgmtp.a12.client/client-core";
import { type FormModel } from "@com.mgmtp.a12.formengine/formengine-core";
import { type DocumentModel } from "@com.mgmtp.a12.kernel/kernel-md-facade/lib/main/js/api.js";

/** @internal */
export type LoadType = "create" | "load";

/** @internal */
export interface CddDataHandler {
	load(loadType: LoadType): SagaGenerator<void>;
	save(config: DataProvider.SaveConfig): SagaGenerator<void>;
	// delete is not supported for CDM activities
}

/** @internal */
export type Models = { formModel: FormModel; documentModel: DocumentModel };
