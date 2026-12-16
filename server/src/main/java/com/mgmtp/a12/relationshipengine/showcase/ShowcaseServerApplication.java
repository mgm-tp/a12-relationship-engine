// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com
package com.mgmtp.a12.relationshipengine.showcase;

import com.mgmtp.a12.dataservices.DataServicesApplication;
import com.mgmtp.a12.dataservices.configuration.DataServicesCoreProperties;
import org.springframework.boot.SpringApplication;

@DataServicesApplication(scanBasePackages = { DataServicesCoreProperties.DS_PACKAGE_PREFIX, "com.mgmtp.a12.relationshipengine.showcase", "com.mgmtp.a12.rmc" })
public class ShowcaseServerApplication {
    public static void main(String[] args) {
        SpringApplication.run(ShowcaseServerApplication.class, args);
    }
}
