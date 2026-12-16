// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// tag::main[]

import type { Middleware } from "redux";
import type { SagaGenerator } from "typed-redux-saga";

import { ApplicationFactories, type ApplicationSetup } from "@com.mgmtp.a12.client/client-core";
import { CRUDFactories } from "@com.mgmtp.a12.crud/crud-core";

export function setup(): ApplicationSetup {
	return ApplicationFactories.createApplicationSetup({
		...otherConfigurations,
		additionalMiddlewares: [...otherMiddlewares, CRUDFactories.createCRUDMiddleware()],
		customSagas: [...otherPlatformSagas, ...CRUDFactories.createSagas()]
	});
}

// end::main[]

const otherMiddlewares: Middleware[] = [];
const otherPlatformSagas: (() => SagaGenerator<void>)[] = [];

declare const otherConfigurations: Parameters<typeof ApplicationFactories.createApplicationSetup>[0];
