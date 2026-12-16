// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com
module.exports = {
	hooks: {
		async afterAllResolved(lockfile) {
			/**
			 * This file can be removed once pnpm has fixed the issue where tarball URLs
			 * are included in the lockfile even with lockfileIncludeTarballUrl.
			 * See https://github.com/pnpm/pnpm/issues/6667
			 */
			for (const key in lockfile.packages) {
				const tarball = lockfile.packages[key].resolution?.tarball;

				if (tarball && !tarball.startsWith("file:")) {
					delete lockfile.packages[key].resolution.tarball;
				}
			}

			return lockfile;
		}
	}
};
