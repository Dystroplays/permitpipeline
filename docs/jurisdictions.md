# DFW Permit Data Sources — Jurisdiction Research

## Overview

This document catalogs permit data sources for the Dallas-Fort Worth metropolitan area, focusing on single-family residential construction permits. Each jurisdiction is evaluated for data accessibility and automation feasibility.

---

## Legend

**System Types:**
- **eTRAKiT** - CentralSquare Technologies permit tracking system
- **Accela** - Accela Citizen Access portal
- **EnerGov** - Tyler Technologies EnerGov (now Citizens Self-Service)
- **Custom** - City-developed proprietary system
- **Open Data** - ArcGIS Hub or dedicated open data portal

**Automation Feasibility:**
- **Automated** - REST API or downloadable datasets available
- **Semi** - Searchable portal, data can be scraped with effort
- **Manual** - Requires manual search/download or records request

---

## High Priority Jurisdictions

### City of Frisco
| Field | Value |
|-------|-------|
| System | eTRAKiT + Custom Portal |
| URL | https://etrakit.friscotexas.gov |
| Portal | https://www.friscotexas.gov/1669/Plans-Permits |
| Access Method | Web search, no bulk download |
| Feasibility | **Semi** |
| Notes | High growth city, many custom builders. eTRAKiT allows permit search by address, permit number. No public API. |

### City of Plano
| Field | Value |
|-------|-------|
| System | eTRAKiT |
| URL | https://etrakit.planotx.org (presumed) |
| Portal | https://www.plano.gov/350/Building-Inspections-Permits |
| Access Method | Web search |
| Feasibility | **Semi** |
| Notes | Large established city. Contact: BuildingPermits@plano.gov, 972-941-7140 |

### City of McKinney
| Field | Value |
|-------|-------|
| System | Custom Development Portal |
| URL | https://www.mckinneytexas.org/1517/Development-Portal |
| Portal | https://www.mckinneytexas.org/243/Building-Inspections |
| Access Method | Online portal with account |
| Feasibility | **Semi** |
| Notes | Growing city. Development portal requires account creation. |

### City of Allen
| Field | Value |
|-------|-------|
| System | Unknown (likely eTRAKiT) |
| Portal | https://www.cityofallen.org/893/Building-and-Permitting |
| Access Method | TBD |
| Feasibility | **Manual** |
| Notes | Needs further research |

### Town of Prosper
| Field | Value |
|-------|-------|
| System | EnerGov (Citizens Self-Service) + eTRAKiT |
| URL | https://etrakit.prospertx.gov |
| Portal | https://www.prospertx.gov/332/Building-Inspections |
| Access Method | Web portal search |
| Feasibility | **Semi** |
| Notes | Fast-growing town, switched to EnerGov Dec 2022. Good custom builder activity. |

### City of Celina
| Field | Value |
|-------|-------|
| System | TBD |
| Portal | https://www.celina-tx.gov |
| Access Method | TBD |
| Feasibility | **Manual** |
| Notes | Rapidly growing exurban city. High priority for custom builders. Needs research. |

---

## County Jurisdictions (Unincorporated Areas)

### Collin County
| Field | Value |
|-------|-------|
| System | Texas Open Data Portal |
| Data URL | https://data.texas.gov/dataset/Collin-CAD-Building-Permits/82ee-gbj5 |
| Portal | https://www.collincountytx.gov/Services/Engineering |
| Access Method | CSV download from state portal |
| Feasibility | **Automated** |
| Notes | CAD building permits available on Texas Open Data. Unincorporated areas only. Contact Engineering: 972-548-3727 |

### Dallas County
| Field | Value |
|-------|-------|
| System | ArcGIS Open Data Hub |
| Data URL | https://dallas-county-open-data-hub-dallascountygis.hub.arcgis.com |
| Access Method | ArcGIS REST API, CSV/JSON downloads |
| Feasibility | **Automated** |
| Notes | Open data hub with GIS data. May include permit data - needs verification. |

### Tarrant County
| Field | Value |
|-------|-------|
| System | TBD |
| Portal | https://www.tarrantcountytx.gov |
| Access Method | TBD |
| Feasibility | **Manual** |
| Notes | Needs research for unincorporated area permits. |

### Denton County
| Field | Value |
|-------|-------|
| System | eTRAKiT |
| URL | https://dntn-trk.aspgov.com/eTRAKiT |
| Access Method | Web portal search |
| Feasibility | **Semi** |
| Notes | eTRAKiT for unincorporated areas. Growing county. |

---

## Major Cities (Lower Priority)

### City of Dallas
| Field | Value |
|-------|-------|
| System | Accela |
| URL | https://aca-prod.accela.com/DALLASTX |
| Open Data | https://www.dallasopendata.com |
| GIS | https://gisservices-dallasgis.opendata.arcgis.com |
| Access Method | Accela portal + Open Data downloads |
| Feasibility | **Automated** (via Open Data) |
| Notes | Large production builder market, but open data may have permit datasets. Check OpenData portal for building permits dataset. |

### City of Fort Worth
| Field | Value |
|-------|-------|
| System | Custom + Open Data |
| Open Data | https://data.fortworthtexas.gov |
| Access Method | CSV, KML, GeoJSON downloads |
| Feasibility | **Automated** |
| Notes | Open data portal with API access. Look for building permits dataset. |

---

## Data Access Summary

### Recommended Starting Points (Phase 1)

1. **Collin County** — Texas Open Data Portal has CSV downloads
2. **Dallas Open Data** — Check for building permits dataset
3. **Fort Worth Open Data** — CSV downloads available
4. **Frisco eTRAKiT** — Semi-automated scraping possible

### Data Fields Typically Available

Most permit systems provide:
- Permit Number
- Issue Date
- Address / Location
- Applicant / Contractor Name
- Permit Type / Description
- Valuation (sometimes)
- Status

### Automation Approach

| Feasibility | Approach |
|-------------|----------|
| Automated | Direct API calls or CSV downloads on schedule |
| Semi | Web scraping with date range searches |
| Manual | Download files manually, upload via Admin UI |

---

## API & Data Format Notes

### ArcGIS REST API
Many Texas jurisdictions use ArcGIS. Endpoints follow pattern:
```
https://services.arcgis.com/{orgId}/arcgis/rest/services/{serviceName}/FeatureServer/0/query?where=1=1&outFields=*&f=json
```

### eTRAKiT Systems
- No public API
- Search by permit number, address, or date range
- Results displayed in HTML tables
- Requires session management for scraping

### Texas Open Data Portal
- Standard Socrata API
- Supports CSV, JSON, GeoJSON exports
- Query with SoQL (Socrata Query Language)
- Example: `https://data.texas.gov/resource/82ee-gbj5.json?$limit=1000`

---

## Next Steps

1. Verify Collin County CAD dataset contains residential permits
2. Search Dallas OpenData for building permits dataset
3. Test Fort Worth Open Data API access
4. Develop eTRAKiT scraper prototype for Frisco
5. Research Celina, Allen, and Tarrant County

---

## Resources

- [Texas Open Data Portal](https://data.texas.gov)
- [Dallas OpenData](https://www.dallasopendata.com)
- [Fort Worth Open Data](https://data.fortworthtexas.gov)
- [Dallas County Open Data Hub](https://dallas-county-open-data-hub-dallascountygis.hub.arcgis.com)
- [HUD Residential Construction Permits by County](https://hudgis-hud.opendata.arcgis.com/datasets/HUD::residential-construction-permits-by-county)
- [Texas Real Estate Research Center - Building Permits](https://trerc.tamu.edu/data/building-permits/)

---

*Last Updated: February 2026*
